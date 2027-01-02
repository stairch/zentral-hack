import { Dashboard } from "@/components/dashboard/dashboard"
import { dashboardChallengesFlag } from "@/lib/flags"

export default async function DashboardPage() {
  const showChallenges = await dashboardChallengesFlag()

  return <Dashboard showChallenges={showChallenges} />
}
