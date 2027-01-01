import { revalidateTag, unstable_cache } from "next/cache"
import { DEFAULT_EVENT_PHASE, type EventPhaseConfig } from "@/lib/event-phase"
import { getPostEventData, loadEventPhaseConfig } from "@/lib/event-phase-server"

// Data of the landing page (app/page.tsx), kept in the Next.js Data Cache and shared by all instances.
// Every admin write that changes this data has to call revalidateHomepage().
const HOMEPAGE_TAG = "homepage"
const CACHE_OPTIONS = { tags: [HOMEPAGE_TAG], revalidate: 60 * 60 }

// Values are stored as JSON, so only return plain data here (a Date would come back as a string).
// Entries can outlive a deployment: bump the version in the key when the shape of the data changes.
// A rejected promise is never stored, so DB errors have to be thrown and handled outside of unstable_cache.
const getCachedConfig = unstable_cache(() => loadEventPhaseConfig(), ["homepage-config", "v1"], CACHE_OPTIONS)

// The config is part of the cache key, so changed switches or numbers never meet an older result
export const getHomepagePostEventData = unstable_cache(
  (config: EventPhaseConfig) => getPostEventData(config),
  ["homepage-post-event-data", "v1"],
  CACHE_OPTIONS
)

export async function getHomepageConfig(): Promise<EventPhaseConfig> {
  try {
    return await getCachedConfig()
  } catch (error) {
    console.error("[Homepage] Failed to load event phase:", error)
    return DEFAULT_EVENT_PHASE
  }
}

// Call after a successful write in a route handler. Expires the data at once (no stale-while-revalidate),
// so the next visit waits for fresh data.
export function revalidateHomepage() {
  revalidateTag(HOMEPAGE_TAG, { expire: 0 })
}
