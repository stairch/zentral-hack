"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { Download, FileText, Loader2, LogOut } from "lucide-react"
import { BrandMark } from "@/components/brand-mark"
import { AccountSettings } from "@/components/dashboard/account-settings"
import { AlertBanner } from "@/components/dashboard/alert-banner"
import { SponsorChallengeEditor } from "@/components/dashboard/sponsor-challenge-editor"
import { Button } from "@/components/ui/button"
import ComingSoon from "@/components/ui/coming-soon"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAuth, type User } from "@/lib/auth-context"
import { useLanguage } from "@/lib/language-context"
import type { SponsorChallengeRecord } from "@/lib/sponsor-challenge"
import type { SponsorProfileData, SponsorRequestDetails } from "@/lib/sponsor-request"
import type { SponsorPackage } from "@/lib/sponsorship-packages"
import { SponsorProfileForm } from "./sponsor-profile-form"
import { SponsorStatusRoute } from "./sponsor-status"

// The team changes the status in the admin panel, an open profile picks it up by itself
const REFRESH_INTERVAL_MS = 30 * 1000

interface DocumentItem {
  id: string
  name: string
  description: string | null
}

// Part of GET /api/dashboard that matters to sponsors
interface DashboardData {
  profile: { category_id: string | null; category_slug: string | null } | null
  categoryDocuments: DocumentItem[]
  globalDocuments: DocumentItem[]
  sponsorChallenge: SponsorChallengeRecord | null
}

const copy = {
  de: {
    home: "Zentral Hack, zur Startseite",
    title: "Partnerprofil",
    switchLanguage: "Switch to English",
    otherLanguage: "EN",
    logout: "Abmelden",
    navigation: "Bereiche",
    company: "Firmenprofil",
    challenge: "Challenge",
    documents: "Dokumente",
    account: "Konto",
    download: (name: string) => `${name} herunterladen`,
    loadFailed: "Ihr Profil konnte nicht geladen werden.",
    retry: "Nochmals versuchen"
  },
  en: {
    home: "Zentral Hack, to the homepage",
    title: "Partner profile",
    switchLanguage: "Auf Deutsch wechseln",
    otherLanguage: "DE",
    logout: "Sign out",
    navigation: "Sections",
    company: "Company profile",
    challenge: "Challenge",
    documents: "Documents",
    account: "Account",
    download: (name: string) => `Download ${name}`,
    loadFailed: "Your profile could not be loaded.",
    retry: "Try again"
  }
} as const

async function fetchData<T>(url: string): Promise<T> {
  const res = await fetch(url, { credentials: "include", cache: "no-store" })
  if (!res.ok) throw new Error(`${url}: status ${res.status}`)
  return (await res.json()).data
}

export function SponsorDashboard({ user, showChallenges }: { user: User; showChallenges: boolean }) {
  const { logout, refreshAuth } = useAuth()
  const { language, setLanguage } = useLanguage()
  const text = copy[language]
  const [profile, setProfile] = useState<SponsorProfileData | null>(null)
  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [packages, setPackages] = useState<SponsorPackage[]>([])
  const [failed, setFailed] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  // Lives here, so switching between the tabs does not lose unsaved input
  const [draft, setDraft] = useState<Partial<SponsorRequestDetails>>({})

  const load = useCallback(async () => {
    setFailed(false)
    try {
      const [profileData, dashboardData, packageData] = await Promise.all([
        fetchData<SponsorProfileData>("/api/sponsor/request"),
        fetchData<DashboardData>("/api/dashboard"),
        fetchData<{ packages: SponsorPackage[] }>("/api/sponsor-contact")
      ])
      setProfile(profileData)
      setDashboard(dashboardData)
      setPackages(packageData.packages)
    } catch (error) {
      console.error("[Sponsor Dashboard]", error)
      setFailed(true)
    }
  }, [])

  const refreshProfile = useCallback(async () => {
    try {
      setProfile(await fetchData<SponsorProfileData>("/api/sponsor/request"))
    } catch (error) {
      // Keeps showing the last known state, the next refresh tries again
      console.warn("[Sponsor Dashboard] Refresh failed:", error)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") void refreshProfile()
    }
    const interval = setInterval(refresh, REFRESH_INTERVAL_MS)
    document.addEventListener("visibilitychange", refresh)
    return () => {
      clearInterval(interval)
      document.removeEventListener("visibilitychange", refresh)
    }
  }, [refreshProfile])

  const handleLogout = async () => {
    setLoggingOut(true)
    await logout()
    // A full page load, because without a user this page already redirects to the login
    window.location.assign("/")
  }

  const documents = [...(dashboard?.globalDocuments ?? []), ...(dashboard?.categoryDocuments ?? [])]
  const categoryId = dashboard?.profile?.category_id ?? null
  const categorySlug = dashboard?.profile?.category_slug ?? ""
  const name = profile?.request?.companyName || [user.firstName, user.lastName].filter(Boolean).join(" ")

  return (
    <div className="bg-background min-h-screen">
      <div className="sticky top-0 z-50">
        <AlertBanner language={language} />
      </div>
      <header className="bg-violet overflow-x-clip text-white [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-offset-4 [&_:focus-visible]:outline-white">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex items-center justify-between py-5">
            <Link href="/" aria-label={text.home}>
              <BrandMark variant="light" className="w-20" priority />
            </Link>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setLanguage(language === "de" ? "en" : "de")}
                aria-label={text.switchLanguage}
                lang={language === "de" ? "en" : "de"}
                className="min-h-11 min-w-11 cursor-pointer rounded-md px-3 font-semibold hover:bg-white/10">
                {text.otherLanguage}
              </button>
              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={loggingOut}
                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-3 font-semibold hover:bg-white/10">
                {loggingOut ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <LogOut className="size-4" aria-hidden />
                )}
                {text.logout}
              </button>
            </div>
          </div>
          {profile && (
            <div className="pt-6 sm:pt-10">
              <h1 className="mb-6 text-lg font-semibold break-words">
                {name ? `${text.title} ${name}` : text.title}
              </h1>
              <SponsorStatusRoute data={profile} />
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 sm:py-10">
        {!profile || !dashboard ? (
          <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4" role="status">
            {failed ? (
              <>
                <p>{text.loadFailed}</p>
                <Button onClick={() => void load()}>{text.retry}</Button>
              </>
            ) : (
              <Loader2 className="text-violet size-8 animate-spin" />
            )}
          </div>
        ) : (
          <Tabs defaultValue="company" className="gap-8">
            <TabsList
              aria-label={text.navigation}
              className="border-border h-auto w-full justify-start gap-6 overflow-x-auto rounded-none border-b bg-transparent p-0">
              {[
                { value: "company", label: text.company },
                // The team assigns a category once the sponsor provides a challenge
                ...(categoryId ? [{ value: "challenge", label: text.challenge }] : []),
                ...(documents.length > 0 ? [{ value: "documents", label: text.documents }] : []),
                { value: "account", label: text.account }
              ].map((tab) => (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="text-muted-foreground data-[state=active]:border-b-violet data-[state=active]:text-violet -mb-px h-auto flex-none cursor-pointer rounded-none border-0 border-b-2 border-transparent bg-transparent px-0 py-3 text-base font-semibold data-[state=active]:bg-transparent data-[state=active]:shadow-none">
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="company">
              <SponsorProfileForm
                data={profile}
                packages={packages}
                accountEmail={user.email}
                draft={draft}
                onDraftChange={setDraft}
                onSaved={setProfile}
                onConflict={() => void refreshProfile()}
              />
            </TabsContent>

            {categoryId && (
              <TabsContent value="challenge">
                {showChallenges ? (
                  <SponsorChallengeEditor
                    categoryName={categorySlug.replace(/-/g, " ")}
                    categorySlug={categorySlug}
                    categoryId={categoryId}
                    initialChallenge={dashboard.sponsorChallenge}
                  />
                ) : (
                  <ComingSoon />
                )}
              </TabsContent>
            )}

            <TabsContent value="documents">
              <ul className="divide-border max-w-3xl divide-y">
                {documents.map((doc) => (
                  <li key={doc.id} className="flex items-center gap-4 py-4">
                    <FileText className="text-violet size-5 shrink-0" aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium break-words">{doc.name}</p>
                      {doc.description && (
                        <p className="text-muted-foreground text-sm break-words">{doc.description}</p>
                      )}
                    </div>
                    <a
                      href={`/api/download-file?fileId=${doc.id}&type=document`}
                      aria-label={text.download(doc.name)}
                      className="hover:bg-muted rounded-md p-3">
                      <Download className="size-5" aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            </TabsContent>

            <TabsContent value="account" className="max-w-2xl">
              <AccountSettings onUpdated={refreshAuth} />
            </TabsContent>
          </Tabs>
        )}
      </main>
    </div>
  )
}
