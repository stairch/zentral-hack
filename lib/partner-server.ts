import { query } from "@/lib/db"
import { PARTNER_TIERS, type PartnerTierStep } from "@/lib/partner-content"
import { type SponsorPackage } from "@/lib/sponsorship-packages"

export type PartnerPackage = SponsorPackage & { step: PartnerTierStep }

export interface PartnerLogo {
  id: string
  name: string
  src: string
  url: string | null
  // Width in percent, as set in the admin panel
  size: number
  background: string | null
  updatedAt: number
}

export interface PartnerPageData {
  // Ordered from bronze to gold, tiers missing in the CRM are left out
  packages: PartnerPackage[]
  // Every company appears once, in the first group that applies
  onBoard: PartnerLogo[]
  organisers: PartnerLogo[]
  pastSponsors: PartnerLogo[]
  // Photos that exist in the gallery, a selected one may have been deleted
  photoIds: string[]
}

// CRM data of the partner search homepage. Only published sponsors leave the server.
// edition: year of the coming event, sponsors of earlier ones are listed separately
export async function getPartnerPageData(edition: number): Promise<PartnerPageData> {
  const [packagesResult, organisersResult, sponsorsResult, photosResult] = await Promise.all([
    query(
      `SELECT id::text, name, name_en, short_description, short_description_en, display_order,
              description, description_en, color, benefits, benefits_en, price, price_status
       FROM sponsor_packages
       ORDER BY display_order ASC`
    ),
    query(
      `SELECT id, name, website_url, logo_size, updated_at
       FROM partner_logos
       WHERE is_active = true
       ORDER BY sort_order ASC`
    ),
    query(
      `SELECT sc.id, sc.company_name, sc.logo_url, sc.website_url, sc.logo_size, sc.logo_bg_color, sc.updated_at,
              sc.edition
       FROM sponsor_contacts sc
       LEFT JOIN sponsor_packages sp ON sp.id::text = sc.tier::text
       WHERE sc.status = 'published' AND sc.logo_url IS NOT NULL AND sc.logo_url <> '' AND sc.edition <= $1
       ORDER BY sp.display_order ASC NULLS LAST, sc.created_at ASC`,
      [edition]
    ),
    query("SELECT id FROM event_photos WHERE category_id IS NULL")
  ])

  const packages = PARTNER_TIERS.flatMap(({ step, names }) => {
    const row = packagesResult.rows.find((pkg) =>
      (names as readonly string[]).includes(String(pkg.name).trim().toLowerCase())
    )
    return row ? [{ ...row, step } as PartnerPackage] : []
  })

  const organisers: PartnerLogo[] = organisersResult.rows.map((row) => ({
    id: row.id,
    name: row.name,
    src: `/api/partner-logo?id=${row.id}`,
    url: row.website_url,
    size: Number(row.logo_size) || 50,
    background: null,
    updatedAt: new Date(row.updated_at).getTime()
  }))
  const toSponsorLogo = (row: (typeof sponsorsResult.rows)[number]): PartnerLogo => ({
    id: row.id,
    name: row.company_name,
    src: row.logo_url.startsWith("https://") ? `/api/sponsor-logo?id=${row.id}` : row.logo_url,
    url: row.website_url,
    size: Number(row.logo_size) || 50,
    background: row.logo_bg_color,
    updatedAt: new Date(row.updated_at).getTime()
  })
  const isNew = (row: { edition: number }) => row.edition === edition

  // Some partners are also sponsors, and sponsors come back
  const shown = new Set<string>()
  const onlyOnce = (logos: PartnerLogo[]) =>
    logos.filter((logo) => {
      const name = logo.name.trim().toLowerCase()
      if (shown.has(name)) return false
      shown.add(name)
      return true
    })

  return {
    packages,
    onBoard: onlyOnce(sponsorsResult.rows.filter(isNew).map(toSponsorLogo)),
    organisers: onlyOnce(organisers),
    pastSponsors: onlyOnce(sponsorsResult.rows.filter((row) => !isNew(row)).map(toSponsorLogo)),
    photoIds: photosResult.rows.map((row) => row.id)
  }
}
