import { NextRequest } from "next/server"
import { query } from "@/lib/db"
import { serverError, successResponse, validationError } from "@/lib/api"
import { createRateLimiter } from "@/lib/rate-limit"
import { notifyTeamAboutRequest, saveSponsorRequest } from "@/lib/sponsor-account"
import { sponsorRequestSchema, type SponsorRequestResult } from "@/lib/sponsor-request"
import { getError } from "@/lib/validation"

const rateLimiter = createRateLimiter("sponsor")

export async function GET() {
  try {
    const result = await query(
      `SELECT
         COALESCE(id::text, LOWER(name)) AS id,
         LOWER(name) AS slug,
         name,
         name_en,
         short_description,
         short_description_en,
         COALESCE(description, '') AS description,
         COALESCE(description_en, '') AS description_en,
         color,
         benefits,
         benefits_en,
         price,
         price_status,
         display_order
       FROM sponsor_packages
       ORDER BY display_order ASC`
    )

    if (result.rows.length > 0) {
      const packages = result.rows.map((row) => {
        return {
          id: row.id,
          slug: row.slug,
          name: row.name || "Paket",
          name_en: row.name_en || row.name,
          short_description: row.short_description || row.description || "",
          short_description_en: row.short_description_en || row.description_en || row.description || "",
          description: row.description || "",
          description_en: row.description_en || row.description || "",
          color: row.color || "",
          benefits: Array.isArray(row.benefits) && row.benefits.length > 0 ? row.benefits : [],
          benefits_en: Array.isArray(row.benefits_en) && row.benefits_en.length > 0 ? row.benefits_en : [],
          price: typeof row.price === "number" ? row.price : null,
          price_status: row.price_status || "hidden",
          display_order: row.display_order
        }
      })

      return successResponse({ packages })
    }
  } catch (error) {
    console.error("Sponsor package fetch error:", error)
  }
}

export async function POST(request: NextRequest) {
  try {
    const rateLimitResponse = await rateLimiter(request)
    if (rateLimitResponse) return rateLimitResponse

    const parsed = sponsorRequestSchema.safeParse(await request.json())
    if (!parsed.success) return validationError(getError(parsed))

    const { hasNewAccount } = await saveSponsorRequest(parsed.data)
    await notifyTeamAboutRequest(parsed.data.companyName)

    const result: SponsorRequestResult = { account: hasNewAccount ? "created" : "exists" }
    return successResponse(result)
  } catch (error) {
    console.error("Sponsor contact error:", error)
    return serverError("Serverfehler")
  }
}
