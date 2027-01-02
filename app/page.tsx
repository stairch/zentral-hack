import type { Metadata } from "next"
import { Suspense } from "react"
import { connection } from "next/server"
import { Navigation } from "@/components/navigation"
import { Hero } from "@/components/hero"
import { About } from "@/components/about"
import { Categories } from "@/components/categories"
import { Schedule } from "@/components/schedule"
import { Partners, CoOrganisers } from "@/components/partners"
import { FAQ } from "@/components/faq"
import { CTA } from "@/components/cta"
import { Footer } from "@/components/footer"
import { PostEventHero } from "@/components/post-event-hero"
import { LeaderboardSection } from "@/components/leaderboard-section"
import { EventGallerySection } from "@/components/event-gallery-section"
import { PostEventCTA } from "@/components/post-event-cta"
import { EventPhaseProvider } from "@/lib/event-phase-context"
import { PartnerLanding } from "@/components/partner/partner-landing"
import { getHomepageConfig, getHomepagePartnerData, getHomepagePostEventData } from "@/lib/homepage-cache"
import { daysUntil } from "@/lib/partner-content"

// The defaults in app/layout.tsx describe the 2026 event
export async function generateMetadata(): Promise<Metadata> {
  await connection()
  const { phase, partner } = await getHomepageConfig()
  if (phase !== "partner") return {}
  return {
    title: `Zentral Hack | ${partner.hero.heading.de} ${partner.hero.headingAccent.de}`,
    description: `${partner.hero.date.de}. ${partner.hero.description.de}`
  }
}

export default async function Home() {
  // Render per request, so the build never queries the database
  await connection()
  const config = await getHomepageConfig()

  // The phase from proxy.ts can lag behind, so Navigation, Partners and Footer get the one used here
  if (config.phase === "post") {
    const data = await getHomepagePostEventData(config)

    return (
      <EventPhaseProvider phase="post">
        <main className="relative">
          <Navigation />
          <PostEventHero hero={config.hero} stats={data.stats} />
          {config.leaderboard.enabled && (
            <LeaderboardSection content={config.leaderboard} categories={data.categories} />
          )}
          {config.gallery.enabled && <EventGallerySection content={config.gallery} photos={data.photos} />}
          <CoOrganisers />
          <Partners />
          <PostEventCTA content={config.cta} />
          <Footer />
        </main>
      </EventPhaseProvider>
    )
  }

  if (config.phase === "partner") {
    return (
      <EventPhaseProvider phase="partner">
        <PartnerLanding
          content={config.partner}
          data={await getHomepagePartnerData(config.partner.hero.eventDate)}
          daysLeft={daysUntil(config.partner.hero.eventDate)}
        />
      </EventPhaseProvider>
    )
  }

  return (
    <EventPhaseProvider phase="live">
      <main className="relative">
        <Navigation showBanners />
        <Hero />
        <About />
        <CoOrganisers />
        <Suspense>
          <Categories />
        </Suspense>
        <Schedule />
        <Partners />
        <FAQ />
        <CTA />
        <Footer />
      </main>
    </EventPhaseProvider>
  )
}
