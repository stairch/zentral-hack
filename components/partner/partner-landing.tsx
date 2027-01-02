"use client"

import { useRef, useState } from "react"
import Image from "next/image"
import { Footer } from "@/components/footer"
import { useLanguage } from "@/lib/language-context"
import { localize, type LocalizedText } from "@/lib/event-phase"
import { srcWithVersion } from "@/lib/helpers"
import { type PartnerContent } from "@/lib/partner-content"
import { type PartnerLogo, type PartnerPackage, type PartnerPageData } from "@/lib/partner-server"
import { getSponsorPackageByLanguage, getSponsorPackagePriceLabel } from "@/lib/sponsorship-packages"
import { cn } from "@/lib/utils"
import { PartnerContact } from "./partner-contact"
import { PartnerHeader } from "./partner-header"
import { PartnerJourney } from "./partner-journey"
import { PartnerPhotos, WidePhoto } from "./partner-photos"
import styles from "./partner.module.css"

const copy = {
  de: {
    skip: "Animation überspringen",
    request: (name: string) => `${name} anfragen`
  },
  en: {
    skip: "Skip animation",
    request: (name: string) => `Request ${name}`
  }
} as const

function Packages({
  content,
  packages,
  onSelect
}: {
  content: PartnerContent["closing"]
  packages: PartnerPackage[]
  onSelect: (packageId: string) => void
}) {
  const { language } = useLanguage()
  return (
    <section className={cn(styles.band, styles.lilac)} id="packages" aria-labelledby="packages-heading">
      <h2 id="packages-heading">{localize(content.packagesHeading, language)}</h2>
      <p className={styles.intro}>{localize(content.packagesDescription, language)}</p>
      <div className={styles.packages}>
        {packages.map((pkg) => {
          const localized = getSponsorPackageByLanguage(pkg, language)
          const price = getSponsorPackagePriceLabel(pkg, language)
          return (
            <article
              key={pkg.id}
              className={styles.package}
              data-step={pkg.step}
              style={{ "--tier": localized.color } as React.CSSProperties}>
              <h3>{localized.name}</h3>
              {price && <strong>{price}</strong>}
              <ul>
                {localized.benefits.map((benefit) => (
                  <li key={benefit}>{benefit}</li>
                ))}
              </ul>
              <a href="#contact" onClick={() => onSelect(pkg.id)}>
                {copy[language].request(localized.name)}
              </a>
            </article>
          )
        })}
      </div>
    </section>
  )
}

function LogoGroup({ id, heading, logos }: { id: string; heading: LocalizedText; logos: PartnerLogo[] }) {
  const { language } = useLanguage()
  if (logos.length === 0) return null
  return (
    <section className={styles.logoGroup} aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`}>{localize(heading, language)}</h2>
      <ul className={styles.logos}>
        {logos.map((logo) => {
          const style =
            logo.background && logo.background !== "transparent" ? { background: logo.background } : undefined
          const image = (
            <Image
              src={srcWithVersion(logo.src, logo.updatedAt)}
              alt={logo.name}
              width={400}
              height={200}
              style={{ width: `${logo.size * 3}px` }}
            />
          )
          return (
            <li key={logo.id}>
              {logo.url ? (
                <a
                  href={logo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.logoTile}
                  style={style}>
                  {image}
                </a>
              ) : (
                <div className={styles.logoTile} style={style}>
                  {image}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function PartnerLanding({
  content,
  data,
  daysLeft
}: {
  content: PartnerContent
  data: PartnerPageData
  daysLeft: number | null
}) {
  const { language } = useLanguage()
  const headerRef = useRef<HTMLElement>(null)
  const [flagName, setFlagName] = useState("")
  const [company, setCompany] = useState("")
  const [interest, setInterest] = useState("")
  const { packages, onBoard, organisers, pastSponsors } = data
  // Only photos that are selected and still in the gallery
  const isShown = (photoId: string) => content.photos.enabled && data.photoIds.includes(photoId)
  const photos = [
    { id: content.photos.photo1, caption: content.photos.caption1 },
    { id: content.photos.photo2, caption: content.photos.caption2 },
    { id: content.photos.photo3, caption: content.photos.caption3 }
  ].filter((photo) => isShown(photo.id))
  const hasLogos = onBoard.length + organisers.length + pastSponsors.length > 0

  return (
    <>
      <div className={styles.page}>
        <a className={styles.skip} href={packages.length > 0 ? "#packages" : "#contact"}>
          {copy[language].skip}
        </a>
        <PartnerHeader
          headerRef={headerRef}
          notice={localize(content.journey.notice, language)}
          showInsights={photos.length > 0}
          showPackages={packages.length > 0}
          showPartners={hasLogos}
        />
        <main>
          <PartnerJourney
            content={content}
            daysLeft={daysLeft}
            packages={packages}
            flagName={flagName}
            onFlagNameChange={(name) => {
              setFlagName(name)
              // The name on the flag is also the company in the form
              setCompany(name)
            }}
            headerRef={headerRef}
          />
          {packages.length > 0 && (
            <Packages content={content.closing} packages={packages} onSelect={setInterest} />
          )}
          {isShown(content.photos.widePhoto) && <WidePhoto content={content.photos} />}
          {photos.length > 0 && <PartnerPhotos heading={content.photos.heading} photos={photos} />}
          {hasLogos && (
            <div className={cn(styles.band, styles.lilac)} id="partners">
              <LogoGroup id="on-board" heading={content.closing.onBoardHeading} logos={onBoard} />
              <LogoGroup id="organisers" heading={content.closing.organisersHeading} logos={organisers} />
              <LogoGroup id="past-sponsors" heading={content.closing.partnersHeading} logos={pastSponsors} />
            </div>
          )}
          <PartnerContact
            content={content.closing}
            packages={packages}
            company={company}
            onCompanyChange={setCompany}
            interest={interest}
            onInterestChange={setInterest}
          />
        </main>
      </div>
      <Footer />
    </>
  )
}
