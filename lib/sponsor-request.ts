import { z } from "zod"
import { isValidUrl } from "@/lib/helpers"
import { emailSchema, passwordSchema } from "@/lib/validation"

// Shared by the request forms, the sponsor profile and the API routes, so no server imports here

export type SponsorStatus = "new" | "contacted" | "confirmed" | "published" | "rejected"

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Maximal ${max} Zeichen`)
    .nullish()
    .transform((value) => value || null)

const optionalEmail = z
  .union([z.literal(""), emailSchema.max(255)])
  .nullish()
  .transform((value) => value || null)

// People type "firma.ch", links need a protocol
function completeUrl(value: string): string {
  const trimmed = value.trim()
  return !trimmed || /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`
}

export function isValidWebsite(value: string): boolean {
  const url = completeUrl(value)
  return isValidUrl(url) && new URL(url).hostname.includes(".")
}

const packageId = z
  .union([z.literal(""), z.string().uuid("Ungültiges Paket")])
  .nullish()
  .transform((value) => value || null)

const detailsSchema = z.object({
  companyName: z.string().trim().min(1, "Firma erforderlich").max(200, "Maximal 200 Zeichen"),
  contactName: z.string().trim().min(1, "Kontaktperson erforderlich").max(200, "Maximal 200 Zeichen"),
  contactFunction: optionalText(100),
  email: z.string().trim().max(255, "Maximal 255 Zeichen").pipe(emailSchema),
  phone: optionalText(20),
  websiteUrl: z
    .string()
    .trim()
    .max(240, "Maximal 240 Zeichen")
    .refine((value) => !value || isValidWebsite(value), "Ungültige Website")
    .nullish()
    .transform((value) => (value ? completeUrl(value) : null)),
  interestedIn: packageId,
  message: optionalText(5000),
  billingAddress: optionalText(500),
  billingEmail: optionalEmail,
  billingReference: optionalText(100)
})

// What a potential partner sends from the homepage
export const sponsorRequestSchema = detailsSchema.pick({
  companyName: true,
  contactName: true,
  email: true,
  phone: true,
  message: true,
  interestedIn: true
})

export type SponsorRequestInput = z.input<typeof sponsorRequestSchema>

// Optional step after the request: the password that turns the prepared account into a usable profile
export const sponsorAccountSchema = z.object({ email: emailSchema, password: passwordSchema })

// What a sponsor edits in the profile, any subset of the details
export const sponsorDetailsSchema = detailsSchema.partial()
export type SponsorDetailsField = keyof z.infer<typeof detailsSchema>

// "created": the profile can be set up now. "exists": the request arrived, but the email already belongs to an account.
export type SponsorRequestResult = { account: "created" | "exists" }
// emailSent: whether the code that confirms the email is on its way
export type SponsorAccountResult = { emailSent: boolean }

export type SponsorRequestDetails = Record<SponsorDetailsField, string>

export interface SponsorProfileRequest extends SponsorRequestDetails {
  id: string
  status: SponsorStatus
  hasLogo: boolean
  // Package agreed with the team, null until they set it
  tier: string | null
  createdAt: string
  updatedAt: number
}

export interface SponsorProfileData {
  request: SponsorProfileRequest | null
  history: { status: SponsorStatus; createdAt: string }[]
}

const NEGOTIATION_FIELDS: readonly SponsorDetailsField[] = ["companyName", "interestedIn", "message"]
const PUBLIC_FIELDS: readonly SponsorDetailsField[] = ["websiteUrl"]

// Once the partnership is confirmed, name and package are agreed. Once it is published, everything on the public
// website stays with the team, so nothing goes online without a review.
export function isSponsorFieldLocked(
  field: SponsorDetailsField | "logo",
  status: SponsorStatus | null
): boolean {
  if (status === "published") {
    return field === "logo" || PUBLIC_FIELDS.includes(field) || NEGOTIATION_FIELDS.includes(field)
  }
  return status === "confirmed" && field !== "logo" && NEGOTIATION_FIELDS.includes(field)
}
