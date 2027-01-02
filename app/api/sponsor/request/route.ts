import { errorResponse, serverError, successResponse, validationError } from "@/lib/api"
import { query } from "@/lib/db"
import { withSponsorAccountAuth, type AuthenticatedRequest } from "@/lib/middleware"
import {
  SPONSOR_DETAILS_COLUMNS,
  findSponsorRequest,
  getSponsorProfile,
  notifyTeamAboutRequest
} from "@/lib/sponsor-account"
import { isSponsorFieldLocked, sponsorDetailsSchema, type SponsorDetailsField } from "@/lib/sponsor-request"
import { getError } from "@/lib/validation"

/** GET /api/sponsor/request - the sponsor's own request with its status and history */
export const GET = withSponsorAccountAuth(async (req: AuthenticatedRequest) => {
  try {
    return successResponse(await getSponsorProfile(req.user!.userId, req.user!.email))
  } catch (error) {
    console.error("[Sponsor Request] GET error:", error)
    return serverError()
  }
})

/**
 * PATCH /api/sponsor/request
 * Updates the details of the sponsor's own request. Status, package and publication stay with the team.
 * Accounts without a request (created by the team) send a new one this way.
 */
export const PATCH = withSponsorAccountAuth(async (req: AuthenticatedRequest) => {
  try {
    const { userId, email } = req.user!
    const parsed = sponsorDetailsSchema.safeParse(await req.json())
    if (!parsed.success) return validationError(getError(parsed))

    // Only the fields that were sent are in here
    const details = parsed.data
    const fields = Object.keys(details) as SponsorDetailsField[]
    if (fields.length === 0) return validationError("Keine Änderungen übermittelt")

    const current = await findSponsorRequest(userId)
    if (fields.some((field) => isSponsorFieldLocked(field, current?.status ?? null))) {
      return errorResponse("Diese Angaben können nur noch vom Team geändert werden", 409)
    }

    const values: (string | null)[] = fields.map((field) => details[field] ?? null)
    const placeholder = (field: SponsorDetailsField, index: number) =>
      field === "interestedIn"
        ? `(SELECT id FROM sponsor_packages WHERE id = $${index + 1})`
        : `$${index + 1}`

    if (current) {
      const assignments = fields.map(
        (field, index) => `${SPONSOR_DETAILS_COLUMNS[field]} = ${placeholder(field, index)}`
      )
      // The status is checked again, the team may have changed it in the meantime
      const result = await query(
        `UPDATE sponsor_contacts SET ${assignments.join(", ")}, updated_at = NOW()
         WHERE id = $${values.length + 1} AND status = $${values.length + 2}`,
        [...values, current.id, current.status]
      )
      if (result.rowCount === 0) return errorResponse("Der Status hat sich geändert, bitte neu laden", 409)
    } else {
      if (!details.companyName || !details.contactName) {
        return validationError("Firma und Kontaktperson erforderlich")
      }
      if (!fields.includes("email")) {
        fields.push("email")
        values.push(email)
      }
      await query(
        `INSERT INTO sponsor_contacts (${fields.map((field) => SPONSOR_DETAILS_COLUMNS[field]).join(", ")}, user_id, status)
         VALUES (${fields.map(placeholder).join(", ")}, $${values.length + 1}, 'new')`,
        [...values, userId]
      )
      await notifyTeamAboutRequest(details.companyName)
    }

    return successResponse(await getSponsorProfile(userId, email))
  } catch (error) {
    console.error("[Sponsor Request] PATCH error:", error)
    return serverError()
  }
})
