import { connection } from "next/server"
import { RegistrationPage } from "@/components/registration-page"
import { getHomepageConfig } from "@/lib/homepage-cache"

export default async function AnmeldungPage() {
  // Render per request, so the build never queries the database
  await connection()
  const { phase, partner } = await getHomepageConfig()
  return <RegistrationPage notice={phase === "partner" ? partner.hero.registration : null} />
}
