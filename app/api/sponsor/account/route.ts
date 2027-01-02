import { NextRequest } from "next/server"
import { errorResponse, serverError, successResponse, validationError } from "@/lib/api"
import { createRateLimiter } from "@/lib/rate-limit"
import { sendSponsorCode, setSponsorPassword } from "@/lib/sponsor-account"
import { sponsorAccountSchema, type SponsorAccountResult } from "@/lib/sponsor-request"
import { getError } from "@/lib/validation"

const rateLimiter = createRateLimiter("signup")

/**
 * POST /api/sponsor/account
 * Sets up the profile after a partner request: saves the password and emails the code that confirms the address.
 * Sending it again requests a new code.
 */
export async function POST(request: NextRequest) {
  try {
    const rateLimitResponse = await rateLimiter(request)
    if (rateLimitResponse) return rateLimitResponse

    const parsed = sponsorAccountSchema.safeParse(await request.json())
    if (!parsed.success) return validationError(getError(parsed))

    const { email, password } = parsed.data
    const userId = await setSponsorPassword(email, password)
    if (!userId) return errorResponse("Für diese E-Mail-Adresse kann kein Profil eingerichtet werden", 409)

    const result: SponsorAccountResult = { emailSent: await sendSponsorCode(userId, email) }
    return successResponse(result)
  } catch (error) {
    console.error("[Sponsor Account] POST error:", error)
    return serverError()
  }
}
