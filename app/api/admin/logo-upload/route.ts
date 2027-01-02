import { del } from "@vercel/blob"
import { withAdminAuth, AuthenticatedRequest } from "@/lib/middleware"
import { serverError, validationError } from "@/lib/api"
import { uploadLogo } from "@/lib/logo-upload"
import { NextResponse } from "next/server"

async function handlePost(req: AuthenticatedRequest) {
  try {
    const formData = await req.formData()
    const result = await uploadLogo(formData.get("file"))
    if ("error" in result) return validationError(result.error)

    return NextResponse.json({ url: result.url }, { status: 200 })
  } catch (error) {
    console.error("Upload error:", error)
    return serverError("Upload failed")
  }
}

async function handleDelete(req: AuthenticatedRequest) {
  try {
    const body = await req.json()
    const blobUrl = body.url
    await del(blobUrl)

    return NextResponse.json(null, { status: 200 })
  } catch (error) {
    console.error("Upload delete error:", error)
    return serverError("Upload delete failed")
  }
}

export const POST = withAdminAuth(handlePost)
export const DELETE = withAdminAuth(handleDelete)
