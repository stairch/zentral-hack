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
import { getHomepageConfig, getHomepagePostEventData } from "@/lib/homepage-cache"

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
