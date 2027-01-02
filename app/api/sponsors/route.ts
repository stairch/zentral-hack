import { connection } from "next/server"
import { query } from "@/lib/db"
import { successResponse } from "@/lib/api"
import { getHomepageConfig } from "@/lib/homepage-cache"
import { editionOfPhase } from "@/lib/partner-content"

/** GET /api/sponsors - published sponsors of the event the homepage is about */
export async function GET() {
  await connection()
  try {
    const { phase, partner } = await getHomepageConfig()
    const result = await query(
      `SELECT
         id,
         company_name,
         logo_url,
         website_url,
         logo_size,
         tier,
         logo_bg_color,
         description,
         description_en,
         updated_at
       FROM sponsor_contacts
       WHERE status = 'published' AND logo_url IS NOT NULL AND logo_url <> '' AND edition = $1
       ORDER BY created_at ASC`,
      [editionOfPhase(phase, partner.hero.eventDate)]
    )

    if (result.rows.length > 0) {
      const sponsors = result.rows.map((row) => {
        return {
          ...row,
          updated_at: new Date(row.updated_at).getTime()
        }
      })

      return successResponse({ sponsors })
    }
  } catch (error) {
    console.error("Sponsors fetch error:", error)
  }

  return successResponse({ sponsors: [] })
}
