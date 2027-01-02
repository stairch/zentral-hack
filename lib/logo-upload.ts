import { put } from "@vercel/blob"
import sharp from "sharp"

const LOGO_MAX_HEIGHT = 200
const LOGO_MAX_WIDTH = 600
const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"]

/** Scales a logo, converts it to WebP and stores it in the private blob store. */
export async function uploadLogo(
  file: FormDataEntryValue | null
): Promise<{ url: string } | { error: string }> {
  if (!(file instanceof File)) return { error: "No file provided" }
  if (!LOGO_TYPES.includes(file.type)) return { error: "Only PNG, JPG, and WEBP files are allowed" }
  if (file.size > 5 * 1024 * 1024) return { error: "File size must be under 5MB" }

  let logo: Buffer
  try {
    logo = await sharp(Buffer.from(await file.arrayBuffer()))
      .resize(LOGO_MAX_WIDTH, LOGO_MAX_HEIGHT, { fit: "inside", withoutEnlargement: false })
      .webp({ quality: 100 })
      .toBuffer()
  } catch {
    return { error: "The file is not a valid image" }
  }

  const blob = await put(file.name.replace(/\.[^.]+$/, "") + ".webp", logo, {
    access: "private",
    addRandomSuffix: true,
    contentType: "image/webp"
  })
  return { url: blob.url }
}
