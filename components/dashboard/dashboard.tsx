"use client"

import { DashboardContent } from "@/components/dashboard/dashboard-content"
import { SponsorDashboard } from "@/components/sponsor/sponsor-dashboard"
import { useAuth } from "@/lib/auth-context"

// Sponsors have their own profile. DashboardContent also handles loading and signed-out visitors.
export function Dashboard({ showChallenges }: { showChallenges: boolean }) {
  const { user } = useAuth()
  if (user?.role === "sponsor") return <SponsorDashboard user={user} showChallenges={showChallenges} />
  return <DashboardContent showChallenges={showChallenges} />
}
