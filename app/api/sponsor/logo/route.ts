import { del } from "@vercel/blob"
import { errorResponse, serverError, successResponse, validationError } from "@/lib/api"
import { query } from "@/lib/db"
import { uploadLogo } from "@/lib/logo-upload"
import { withSponsorAccountAuth, type AuthenticatedRequest } from "@/lib/middleware"
import { findSponsorRequest, getSponsorProfile } from "@/lib/sponsor-account"
import { isSponsorFieldLocked } from "@/lib/sponsor-request"

async function deleteBlob(url: string | null) {
  if (!url?.startsWith("https://")) return
  try {
    await del(url)
  } catch (error) {
    console.warn("[Sponsor Logo] Blob deletion failed, continuing:", error)
  }
}

// Replaces the logo of the sponsor's own request, null removes it. The file it replaces is deleted afterwards.
async function saveLogo(req: AuthenticatedRequest, upload: (() => ReturnType<typeof uploadLogo>) | null) {
  const { userId, email } = req.user!
  const request = await findSponsorRequest(userId)
  if (!request) return validationError("Bitte zuerst die Firmenangaben speichern")
  if (isSponsorFieldLocked("logo", request.status)) {
    return errorResponse("Das Logo kann nur noch vom Team geändert werden", 409)
  }

  const uploaded = upload ? await upload() : null
  if (uploaded && "error" in uploaded) return validationError(uploaded.error)

  const result = await query(
    "UPDATE sponsor_contacts SET logo_url = $1, updated_at = NOW() WHERE id = $2 AND status <> 'published'",
    [uploaded?.url ?? null, request.id]
  )
  if (result.rowCount === 0) {
    await deleteBlob(uploaded?.url ?? null)
    return errorResponse("Das Logo kann nur noch vom Team geändert werden", 409)
  }

  await deleteBlob(request.logo_url)
  return successResponse(await getSponsorProfile(userId, email))
}

export const POST = withSponsorAccountAuth(async (req: AuthenticatedRequest) => {
  try {
    const formData = await req.formData()
    return await saveLogo(req, () => uploadLogo(formData.get("file")))
  } catch (error) {
    console.error("[Sponsor Logo] POST error:", error)
    return serverError("Upload failed")
  }
})

export const DELETE = withSponsorAccountAuth(async (req: AuthenticatedRequest) => {
  try {
    return await saveLogo(req, null)
  } catch (error) {
    console.error("[Sponsor Logo] DELETE error:", error)
    return serverError()
  }
})
