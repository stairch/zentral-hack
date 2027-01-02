import { query } from "@/lib/db"
import { successResponse, serverError, validationError, notFoundError } from "@/lib/api"
import { withAdminAuth, AuthenticatedRequest } from "@/lib/middleware"
import { revalidateHomepage } from "@/lib/homepage-cache"
import { notifySponsor } from "@/lib/sponsor-account"

async function handleGet() {
  try {
    const result = await query(
      `SELECT
         sc.id,
         sc.company_name,
         sc.contact_name,
         sc.contact_function,
         sc.email,
         sc.phone,
         sc.interested_in,
         sc.message,
         sc.status,
         sc.created_at,
         sc.logo_url,
         sc.website_url,
         sc.logo_size,
         sc.tier,
         sc.logo_bg_color,
         sc.description,
         sc.description_en,
         sc.edition,
         sc.billing_address,
         sc.billing_email,
         sc.billing_reference,
         sc.updated_at,
         u.email AS account_email,
         u.email_verified AS account_verified
       FROM sponsor_contacts sc
       LEFT JOIN users u ON u.id = sc.user_id AND u.is_active = true
       ORDER BY sc.created_at ASC`
    )

    if (result.rows.length > 0) {
      const contacts = result.rows.map((row) => {
        return {
          id: row.id,
          company_name: row.company_name,
          contact_name: row.contact_name,
          contact_function: row.contact_function,
          email: row.email,
          phone: row.phone,
          interested_in: row.interested_in,
          message: row.message,
          status: row.status,
          created_at: row.created_at,
          logo_url: row.logo_url,
          website_url: row.website_url,
          logo_size: row.logo_size,
          tier: row.tier,
          logo_bg_color: row.logo_bg_color,
          description: row.description,
          description_en: row.description_en,
          edition: row.edition,
          billing_address: row.billing_address,
          billing_email: row.billing_email,
          billing_reference: row.billing_reference,
          account_email: row.account_email,
          account_verified: row.account_verified,
          updated_at: new Date(row.updated_at).getTime()
        }
      })

      return successResponse({ contacts })
    }
  } catch (error) {
    console.error("Sponsor contacts fetch error:", error)
  }

  return successResponse({ contacts: [] })
}

async function handlePatch(req: AuthenticatedRequest) {
  try {
    const body = await req.json()
    const { id, status } = body

    if (!id) return validationError("Sponsor ID required")

    const ALLOWED_STATUS = ["new", "contacted", "confirmed", "rejected"]

    const fields: string[] = []
    const values: (string | number | boolean)[] = []
    let idx = 1

    if (status !== undefined) {
      if (!ALLOWED_STATUS.includes(status)) {
        return validationError(`Invalid status. Allowed: ${ALLOWED_STATUS.join(", ")}`)
      }
      fields.push("status = $" + idx)
      values.push(status)
      idx++
    }

    if (fields.length === 0) return validationError("No fields to update")

    fields.push("updated_at = NOW()")
    values.push(id)

    const result = await query(
      `WITH previous AS (SELECT id, status FROM sponsor_contacts WHERE id = $${idx} FOR UPDATE)
       UPDATE sponsor_contacts sc SET ${fields.join(", ")}
       FROM previous WHERE sc.id = previous.id
       RETURNING sc.*, previous.status AS previous_status`,
      values
    )

    if (result.rows.length === 0) return notFoundError("Sponsor not found")
    revalidateHomepage()

    const { previous_status: previousStatus, ...sponsor } = result.rows[0]
    // Taking a logo off the website also sets "confirmed", that is no news for the sponsor
    const isNews =
      (status === "confirmed" && previousStatus !== "confirmed" && previousStatus !== "published") ||
      (status === "rejected" && previousStatus !== "rejected")
    const emailSent = isNews ? await notifySponsor(status, sponsor) : null

    return successResponse({ sponsor, emailSent })
  } catch (error) {
    console.error("[Admin Sponsors] PATCH Error:", error)
    return serverError()
  }
}

async function handlePost(req: AuthenticatedRequest) {
  try {
    const body = await req.json()
    const { companyName, contactName, email, phone, message, interestedIn } = body

    if (!companyName || !contactName || !email) {
      return validationError("Company name, contact name and e-mail required")
    }

    const result = await query(
      `INSERT INTO sponsor_contacts (company_name, contact_name, email, phone, message, interested_in, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'confirmed')
       RETURNING id, company_name, contact_name, email, phone, interested_in, message, status, created_at, logo_url, website_url, logo_size, tier, logo_bg_color, description, description_en, edition, updated_at`,
      [companyName, contactName, email, phone || null, message || null, interestedIn || null]
    )

    revalidateHomepage()

    const row = result.rows[0]
    return successResponse({
      contact: {
        ...row,
        updated_at: new Date(row.updated_at).getTime()
      }
    })
  } catch (error) {
    console.error("[Admin Sponsors] POST Error:", error)
    return serverError()
  }
}

export const GET = withAdminAuth(handleGet)
export const PATCH = withAdminAuth(handlePatch)
export const POST = withAdminAuth(handlePost)
