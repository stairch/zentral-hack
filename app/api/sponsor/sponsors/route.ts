import { query } from "@/lib/db"
import { successResponse, serverError } from "@/lib/api"
import { withSponsorAuth } from "@/lib/middleware"

/**
 * GET /api/sponsor/sponsors
 * Sponsors that can be linked to a challenge, including confirmed ones that are not public yet
 */
export const GET = withSponsorAuth(async () => {
  try {
    const result = await query(
      `SELECT id, company_name
       FROM sponsor_contacts
       WHERE status IN ('confirmed', 'published')
       ORDER BY created_at ASC`
    )
    return successResponse({ sponsors: result.rows })
  } catch (error) {
    console.error("[Sponsor Sponsors] GET error:", error)
    return serverError("Fehler beim Laden der Sponsoren")
  }
})
