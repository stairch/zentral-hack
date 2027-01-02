import { randomBytes } from "crypto"
import type { PoolClient } from "pg"
import type { z } from "zod"
import { generateVerificationCode, hashCode, hashPassword } from "@/lib/auth"
import { Emails } from "@/lib/constants"
import { getClient, query } from "@/lib/db"
import type {
  SponsorDetailsField,
  SponsorProfileData,
  SponsorProfileRequest,
  sponsorRequestSchema
} from "@/lib/sponsor-request"
import { canSignInNow } from "@/lib/event-phase-server"
import {
  sendGeneral2FACodeEmail,
  sendNewSponsorEmail,
  sendSponsorStatusEmail
} from "@/lib/transactional-emails"

type SponsorRequest = z.output<typeof sponsorRequestSchema>

export const SPONSOR_DETAILS_COLUMNS: Record<SponsorDetailsField, string> = {
  companyName: "company_name",
  contactName: "contact_name",
  contactFunction: "contact_function",
  email: "email",
  phone: "phone",
  websiteUrl: "website_url",
  interestedIn: "interested_in",
  message: "message",
  billingAddress: "billing_address",
  billingEmail: "billing_email",
  billingReference: "billing_reference"
}

// Finds or creates the sponsor account for a request. Returns null if the email belongs to an account already in use:
// anyone can fill in the form, so such an account must stay untouched.
async function resolveAccount(client: PoolClient, request: SponsorRequest, unusablePasswordHash: string) {
  const [firstName, ...rest] = request.contactName.split(/\s+/)
  const lastName = rest.join(" ") || null

  const existing = await client.query(
    `SELECT id, role, email_verified, is_active, category_id, admin_role_id
     FROM users WHERE email = $1 FOR UPDATE`,
    [request.email]
  )
  const user = existing.rows[0]

  if (!user) {
    const created = await client.query(
      `INSERT INTO users (email, password_hash, first_name, last_name, role)
       VALUES ($1, $2, $3, $4, 'sponsor') RETURNING id`,
      [request.email, unusablePasswordHash, firstName, lastName]
    )
    await client.query("INSERT INTO profiles (user_id) VALUES ($1)", [created.rows[0].id])
    return created.rows[0].id as string
  }

  const isUnused = user.is_active && !user.email_verified && !user.category_id && !user.admin_role_id
  if (!isUnused) return null

  // Another request before the profile was opened. A password that is already set stays valid.
  if (user.role === "sponsor") return user.id as string
  if (user.role !== "user") return null

  // Abandoned sign-up of a participant: nobody confirmed this address, so the request may take it over
  await client.query(
    `UPDATE users SET password_hash = $1, first_name = $2, last_name = $3, role = 'sponsor', updated_at = NOW()
     WHERE id = $4`,
    [unusablePasswordHash, firstName, lastName, user.id]
  )
  return user.id as string
}

/**
 * Saves a partner request together with its account. The request reaches the CRM in any case.
 * The account has no known password yet: it is set right after the request or later with "forgot password".
 */
export async function saveSponsorRequest(request: SponsorRequest): Promise<{ hasNewAccount: boolean }> {
  const unusablePasswordHash = await hashPassword(randomBytes(32).toString("hex"))
  const client = await getClient()
  try {
    await client.query("BEGIN")
    const userId = await resolveAccount(client, request, unusablePasswordHash)
    await client.query(
      `INSERT INTO sponsor_contacts
         (company_name, contact_name, email, phone, message, interested_in, user_id, status)
       VALUES ($1, $2, $3, $4, $5, (SELECT id FROM sponsor_packages WHERE id = $6), $7, 'new')`,
      [
        request.companyName,
        request.contactName,
        request.email,
        request.phone,
        request.message,
        request.interestedIn,
        userId
      ]
    )
    await client.query("COMMIT")
    return { hasNewAccount: userId !== null }
  } catch (error) {
    await client.query("ROLLBACK")
    throw error
  } finally {
    client.release()
  }
}

/**
 * Sets the password of an account that a request prepared. Returns the user id, or null if there is no such account
 * or its email is confirmed already: then only its owner may change the password.
 * Knowing the email is enough here, because signing in always needs the code sent to that address.
 */
export async function setSponsorPassword(email: string, password: string): Promise<string | null> {
  const result = await query(
    `UPDATE users SET password_hash = $1, updated_at = NOW()
     WHERE email = $2 AND role = 'sponsor' AND is_active AND email_verified IS NOT TRUE
       AND category_id IS NULL AND admin_role_id IS NULL
     RETURNING id`,
    [await hashPassword(password), email]
  )
  return result.rows[0]?.id ?? null
}

/** Emails a sign-in code. Returns false if that failed, the code can then be requested again. */
export async function sendSponsorCode(userId: string, email: string): Promise<boolean> {
  try {
    const code = generateVerificationCode()
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000)
    await query("DELETE FROM two_fa_tokens WHERE user_id = $1 AND verified = false", [userId])
    await query("INSERT INTO two_fa_tokens (user_id, code, expires_at) VALUES ($1, $2, $3)", [
      userId,
      await hashCode(code),
      expiresAt.toISOString()
    ])
    await sendGeneral2FACodeEmail(email, code)
    return true
  } catch (error) {
    console.error("[Sponsor Account] Failed to send code:", error)
    return false
  }
}

/** Tells the team about a new request. The request is already saved, so a failing email must not fail it. */
export async function notifyTeamAboutRequest(companyName: string): Promise<void> {
  const recipient =
    process.env.NODE_ENV === "production" ? Emails.sponsoringZentralHack : process.env.TEST_EMAIL
  if (!recipient) return
  try {
    await sendNewSponsorEmail([recipient], companyName)
  } catch (error) {
    console.error("[Sponsor Account] Failed to notify the team:", error)
  }
}

/**
 * Emails the sponsor the result of a request. Returns null if nothing was to be sent: outside of production only
 * TEST_EMAIL gets emails. The status is already saved, so a failing email must not fail the change.
 */
export async function notifySponsor(
  status: "confirmed" | "rejected" | "published",
  contact: { email: string; company_name: string; contact_name: string; user_id: string | null }
): Promise<boolean | null> {
  const recipient = process.env.NODE_ENV === "production" ? contact.email : process.env.TEST_EMAIL
  if (!recipient) return null
  try {
    const hasProfile = !!contact.user_id && (await canSignInNow("sponsor"))
    await sendSponsorStatusEmail(status, recipient, {
      companyName: contact.company_name,
      contactName: contact.contact_name,
      profileUrl: hasProfile
        ? `${process.env.NEXT_PUBLIC_APP_URL || "https://zentralhack.ch"}/dashboard`
        : undefined
    })
    return true
  } catch (error) {
    console.error("[Sponsor Account] Failed to notify the sponsor:", error)
    return false
  }
}

/** The request shown in the profile: the latest one of this account. */
export async function findSponsorRequest(userId: string) {
  const result = await query(
    "SELECT * FROM sponsor_contacts WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1",
    [userId]
  )
  return result.rows[0] ?? null
}

// Accounts created by the team, or requests sent before there were accounts: match them by the verified email
async function claimSponsorRequest(userId: string, email: string) {
  const result = await query(
    `UPDATE sponsor_contacts SET user_id = $1
     WHERE id = (SELECT id FROM sponsor_contacts
                 WHERE user_id IS NULL AND LOWER(email) = LOWER($2)
                 ORDER BY status = 'published' DESC, status = 'confirmed' DESC, created_at DESC
                 LIMIT 1)
     RETURNING *`,
    [userId, email]
  )
  return result.rows[0] ?? null
}

export async function getSponsorProfile(userId: string, email: string): Promise<SponsorProfileData> {
  const row = (await findSponsorRequest(userId)) ?? (await claimSponsorRequest(userId, email))
  if (!row) return { request: null, history: [] }

  const history = await query(
    `SELECT status, created_at FROM sponsor_contact_status_history
     WHERE sponsor_contact_id = $1 ORDER BY created_at ASC`,
    [row.id]
  )
  const details = Object.fromEntries(
    Object.entries(SPONSOR_DETAILS_COLUMNS).map(([field, column]) => [field, row[column] ?? ""])
  ) as Record<SponsorDetailsField, string>

  const request: SponsorProfileRequest = {
    ...details,
    id: row.id,
    status: row.status,
    hasLogo: !!row.logo_url,
    tier: row.tier,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).getTime()
  }
  return {
    request,
    history: history.rows.map((entry) => ({
      status: entry.status,
      createdAt: new Date(entry.created_at).toISOString()
    }))
  }
}
