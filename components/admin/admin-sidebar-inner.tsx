"use client"

import { useState, useEffect } from "react"
import { useUnseenChangelog } from "@/hooks/use-unseen-changelog"
import { useNewSponsors } from "@/hooks/use-new-sponsors"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { useAuth } from "@/lib/auth-context"
import { useLanguage } from "@/lib/language-context"
import { Button } from "@/components/ui/button"
import {
  LayoutDashboard,
  Users,
  FolderOpen,
  Mail,
  LogOut,
  Menu,
  X,
  Sparkles,
  MessageSquare,
  UserCog,
  Trophy,
  ClipboardCheck,
  MessageCircle,
  Megaphone,
  Lock,
  ShieldCheck,
  Bug,
  ArrowLeft,
  ScrollText,
  SquareArrowOutUpRight,
  ChevronDown,
  Newspaper,
  LayoutTemplate,
  MailCheck,
  Contact,
  Globe,
  ToggleRight,
  type LucideIcon
} from "lucide-react"
import { cn } from "@/lib/utils"
import { BrandMark } from "@/components/brand-mark"
import { WebsiteModeChip } from "@/components/admin/website-mode-chip"
import {
  LIVE_CONTENT_SECTIONS,
  PARTNER_CONTENT_SECTIONS,
  RECAP_CONTENT_SECTIONS,
  WEBSITE_MODE_HREF,
  type WebsiteContentSection
} from "@/components/admin/website-content-sections"
import { DEFAULT_CATEGORY_PARTNER_PERMISSIONS } from "@/lib/admin-permissions"
import { Urls } from "@/lib/constants"

const copy = {
  de: {
    dashboard: "Dashboard",
    registrations: "Anmeldungen",
    users: "Benutzer",
    teams: "Teams",
    teamsOverview: "Übersicht",
    teamChats: "Team-Chats",
    documents: "Dokumente",
    challengesGroup: "Challenges",
    categories: "Kategorien",
    challenges: "Challenges",
    challengeSubmissions: "Challenge Submissions",
    website: "Website Content",
    liveSection: "Live-Seite",
    partnerSection: "Partnersuche",
    recapSection: "Rückblick",
    emails: "Emails",
    emailsNotifications: "Benachrichtigungen",
    emailsNewsletter: "Newsletter",
    emailsTransactional: "Systemnachrichten",
    emailsTemplates: "Templates",
    emailsContacts: "Kontakte",
    sponsors: "Sponsoren",
    roles: "Rollen",
    websiteMode: "Website-Modus",
    announcements: "Ankündigungen",
    adminPanel: "Admin Panel",
    categoryAdmin: "Kategorien-Admin",
    logout: "Abmelden",
    backToDashboard: "Zurück",
    home: "Zentral Hack Startseite",
    bugReport: "Fehler melden",
    featureRequest: "Feature anfragen",
    changelog: "Changelog"
  },
  en: {
    dashboard: "Dashboard",
    registrations: "Registrations",
    users: "Users",
    teams: "Teams",
    teamsOverview: "Overview",
    teamChats: "Team Chats",
    documents: "Documents",
    challengesGroup: "Challenges",
    categories: "Categories",
    challenges: "Challenges",
    challengeSubmissions: "Challenge Submissions",
    website: "Website Content",
    liveSection: "Live site",
    partnerSection: "Partner search",
    recapSection: "Recap",
    emails: "Emails",
    emailsNotifications: "Notifications",
    emailsNewsletter: "Newsletter",
    emailsTransactional: "System messages",
    emailsTemplates: "Templates",
    emailsContacts: "Contacts",
    sponsors: "Sponsors",
    roles: "Roles",
    websiteMode: "Website Mode",
    announcements: "Announcements",
    adminPanel: "Admin Panel",
    categoryAdmin: "Category Admin",
    logout: "Log Out",
    backToDashboard: "Back",
    home: "Zentral Hack Home",
    bugReport: "Report bug",
    featureRequest: "Request feature",
    changelog: "Changelog"
  }
} as const

interface AdminSidebarPropsType {
  releasedItems: { id: string; isReleased: boolean }[]
}

// permissionKey: matches admin_roles.permissions entries to gate visibility for custom-role users.
// children: optional one level of sub-navigation, rendered as a collapsible group.
// section: optional sub-group label inside a group, shown above the first child of each section.
interface NavItemType {
  id: string
  href: string
  label: string
  icon: LucideIcon
  permissionKey: string | null
  adminOnly: boolean
  external?: boolean
  isReleased?: boolean
  section?: string
  children?: NavItemType[]
}

export default function AdminSidebarInner({ releasedItems }: AdminSidebarPropsType) {
  const pathname = usePathname()
  const router = useRouter()
  const { logout, user } = useAuth()
  const { language, setLanguage } = useLanguage()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [expandedGroups, setExpandedGroups] = useState<string[]>([])

  const toggleGroup = (id: string) =>
    setExpandedGroups((prev) => (prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]))

  // deactivate scroll when menu open
  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : ""
  }, [mobileMenuOpen])

  const isAdmin = user?.role === "admin"
  const text = copy[language]
  const { hasUnseen, latestEntry, isMinorOrMajor } = useUnseenChangelog()
  const { hasNew: hasNewSponsors } = useNewSponsors()

  const toContentNavItem = (item: WebsiteContentSection, section: string): NavItemType => ({
    id: item.id,
    href: item.href,
    label: item.label[language],
    icon: item.icon,
    permissionKey: item.permissionKey,
    adminOnly: true,
    section
  })

  const allNavItems: NavItemType[] = [
    {
      id: "root",
      href: "/admin",
      label: text.dashboard,
      icon: LayoutDashboard,
      permissionKey: null,
      adminOnly: false
    },
    {
      id: "users",
      href: "/admin/users",
      label: text.users,
      icon: UserCog,
      permissionKey: "users",
      adminOnly: false
    },
    {
      id: "group-teams",
      href: "/admin/teams",
      label: text.teams,
      icon: Users,
      permissionKey: null,
      adminOnly: false,
      children: [
        {
          id: "teams",
          href: "/admin/teams",
          label: text.teamsOverview,
          icon: Users,
          permissionKey: "teams",
          adminOnly: false
        },
        {
          id: "team-chats",
          href: "/admin/team-chats",
          label: text.teamChats,
          icon: MessageCircle,
          permissionKey: "team-chats",
          adminOnly: false
        },
        {
          id: "announcements",
          href: "/admin/announcements",
          label: text.announcements,
          icon: Megaphone,
          permissionKey: "announcements",
          adminOnly: false
        }
      ]
    },
    {
      id: "group-challenges",
      href: "/admin/challenges",
      label: text.challengesGroup,
      icon: Trophy,
      permissionKey: null,
      adminOnly: false,
      children: [
        {
          id: "categories",
          href: "/admin/categories",
          label: text.categories,
          icon: Sparkles,
          permissionKey: "categories",
          adminOnly: false
        },
        {
          id: "challenges",
          href: "/admin/challenges",
          label: text.challenges,
          icon: Trophy,
          permissionKey: "challenges",
          adminOnly: false
        },
        {
          id: "challenge-submissions",
          href: "/admin/challenge-submissions",
          label: text.challengeSubmissions,
          icon: ClipboardCheck,
          permissionKey: "challenge-submissions",
          adminOnly: false
        },
        {
          id: "documents",
          href: "/admin/documents",
          label: text.documents,
          icon: FolderOpen,
          permissionKey: "documents",
          adminOnly: false
        }
      ]
    },
    {
      id: "group-website",
      href: "/admin/about",
      label: text.website,
      icon: Globe,
      permissionKey: null,
      adminOnly: true,
      children: [
        ...LIVE_CONTENT_SECTIONS.map((item) => toContentNavItem(item, text.liveSection)),
        ...PARTNER_CONTENT_SECTIONS.map((item) => toContentNavItem(item, text.partnerSection)),
        ...RECAP_CONTENT_SECTIONS.map((item) => toContentNavItem(item, text.recapSection))
      ]
    },
    {
      id: "sponsors",
      href: "/admin/sponsors",
      label: text.sponsors,
      icon: MessageSquare,
      permissionKey: "sponsors",
      adminOnly: true
    },
    {
      id: "roles",
      href: "/admin/roles",
      label: text.roles,
      icon: ShieldCheck,
      permissionKey: null,
      adminOnly: true
    },
    {
      id: "emails",
      href: "/admin/emails",
      label: text.emails,
      icon: Mail,
      permissionKey: "emails",
      adminOnly: true,
      children: [
        {
          id: "emails-newsletter",
          href: "/admin/emails/newsletter",
          label: text.emailsNewsletter,
          icon: Newspaper,
          permissionKey: "emails",
          adminOnly: true
        },
        {
          id: "emails-transactional",
          href: "/admin/emails/transactional",
          label: text.emailsTransactional,
          icon: MailCheck,
          permissionKey: "emails",
          adminOnly: true
        },
        {
          id: "emails-templates",
          href: Urls.resendTemplates,
          label: text.emailsTemplates,
          icon: LayoutTemplate,
          permissionKey: "emails",
          adminOnly: true,
          external: true
        },
        {
          id: "emails-contacts",
          href: Urls.resendContacts,
          label: text.emailsContacts,
          icon: Contact,
          permissionKey: "emails",
          adminOnly: true,
          external: true
        }
      ]
    },
    {
      id: "website-mode",
      href: WEBSITE_MODE_HREF,
      label: text.websiteMode,
      icon: ToggleRight,
      permissionKey: "event-phase",
      adminOnly: true
    }
  ]

  // Merge feature-flag release state into nav items; sub-items inherit an unreleased group
  const mergeReleaseState = (navItem: NavItemType, parentReleased = true): NavItemType => {
    const match = releasedItems.find((link) => link.id === navItem.id)
    const isReleased = parentReleased && (match ? match.isReleased : true)
    return {
      ...navItem,
      isReleased,
      children: navItem.children?.map((child) => mergeReleaseState(child, isReleased))
    }
  }

  const isItemVisible = (item: NavItemType) => {
    if (isAdmin) return true
    // Custom-role user: sidebar driven entirely by their permissions array
    if (user?.permissions) {
      if (item.permissionKey === null) return true // dashboard + admin-only items without a key never shown
      // "registrations" was merged into "users", so keep working roles saved with the old key
      if (item.id === "users") {
        return user.permissions.includes("users") || user.permissions.includes("registrations")
      }
      return user.permissions.includes(item.permissionKey)
    }
    // Legacy category_partner without custom role: use default permission set
    if (user?.role === "category_partner") {
      if (item.permissionKey === null) return !item.adminOnly
      return DEFAULT_CATEGORY_PARTNER_PERMISSIONS.includes(item.permissionKey)
    }
    return !item.adminOnly
  }

  // Groups are visible when at least one sub-item is; a group with a single visible sub-item collapses into it.
  const filterNavItems = (items: NavItemType[]): NavItemType[] =>
    items.flatMap((item) => {
      if (!item.children) return isItemVisible(item) ? [item] : []
      const children = filterNavItems(item.children)
      if (children.length === 0) return []
      if (children.length === 1) return children
      return [{ ...item, children }]
    })

  const navItems = filterNavItems(allNavItems.map((item) => mergeReleaseState(item)))

  const handleLogout = async () => {
    await logout()
    router.push("/")
    router.refresh()
  }

  const handleBackToDashboard = async () => {
    router.push("/dashboard")
  }

  const NavLeaf = ({ item, nested = false }: { item: NavItemType; nested?: boolean }) => {
    const isActive = pathname === item.href
    const external = item.external
    const released = item.isReleased !== false
    return (
      <Link
        href={item.href}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        onClick={() => setMobileMenuOpen(false)}
        className={cn(
          "flex items-center justify-between rounded-lg text-sm font-medium transition-colors",
          nested ? "px-4 py-2" : "px-4 py-3",
          isActive
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        )}>
        <div className="flex items-center gap-3">
          <div className="relative">
            <item.icon className={cn(nested ? "h-4 w-4" : "h-5 w-5")} />
            {item.id === "sponsors" && hasNewSponsors && (
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
              </span>
            )}
          </div>
          {item.label}
        </div>
        {released ? (
          external && <SquareArrowOutUpRight className="h-4 w-4" />
        ) : (
          <div
            className={`border px-1.5 py-0.5 ${isActive ? "border-white text-white" : "text-muted-foreground border-neutral-200 bg-neutral-50"} flex items-center gap-1 rounded-sm text-xs`}>
            <Lock className="h-3 w-3 stroke-[2.5px]" />
          </div>
        )}
      </Link>
    )
  }

  const NavGroup = ({ item }: { item: NavItemType }) => {
    const children = item.children ?? []
    const hasActiveChild = children.some((child) => pathname === child.href)
    const isOpen = expandedGroups.includes(item.id) || hasActiveChild
    return (
      <div>
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => toggleGroup(item.id)}
          className={cn(
            "flex w-full cursor-pointer items-center justify-between rounded-lg px-4 py-3 text-sm font-medium transition-colors",
            hasActiveChild ? "text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
          )}>
          <div className="flex items-center gap-3">
            <item.icon className="h-5 w-5" />
            {item.label}
          </div>
          <ChevronDown className={cn("h-4 w-4 transition-transform", isOpen && "rotate-180")} />
        </button>
        {isOpen && (
          <div className="border-border mt-1 ml-4 space-y-1 border-l pl-2">
            {children.map((child, index) => (
              // Keyed by id, the same page can be listed in several sections
              <div key={child.id}>
                {child.section && child.section !== children[index - 1]?.section && (
                  <p
                    className={cn(
                      "text-muted-foreground px-4 pb-1 text-[11px] font-semibold tracking-wider uppercase",
                      index === 0 ? "pt-1" : "pt-3"
                    )}>
                    {child.section}
                  </p>
                )}
                <NavLeaf item={child} nested />
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  const NavContent = () => (
    <>
      {/* Logo */}
      <div className="border-border border-b p-6">
        <div className="flex items-start justify-between">
          <Link href="/" className="inline-block" aria-label={text.home}>
            <BrandMark className="w-32" imageClassName="drop-shadow-sm" priority />
          </Link>
          <button
            className="text-muted-foreground hover:text-foreground -mt-1 -mr-1 p-1 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu">
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="text-muted-foreground mt-1 text-xs">{isAdmin ? text.adminPanel : text.categoryAdmin}</p>
        {/* Only admins can open the website mode page */}
        {isAdmin && <WebsiteModeChip onNavigate={() => setMobileMenuOpen(false)} />}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto p-4">
        {navItems.map((item) =>
          item.children && item.children.length > 0 && item.isReleased ? (
            <NavGroup key={item.id} item={item} />
          ) : (
            <NavLeaf key={item.href} item={item} />
          )
        )}
      </nav>
      {/* Footer */}
      <div className="border-border space-y-2 border-t p-4">
        {/* Language toggle */}
        <div className="flex items-center gap-2 px-1">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as "de" | "en")}
            className="border-border bg-background text-muted-foreground w-full cursor-pointer rounded-md border px-3 py-2 text-sm">
            <option value="de">Deutsch</option>
            <option value="en">English</option>
          </select>
        </div>
        <div>
          <Link href={Urls.changelog} className="hover:text-primary transition-colors duration-300">
            <Button
              variant="ghost"
              size="default"
              // we need to add px-3 manually because svg is inside div
              className="text-muted-foreground hover:text-foreground w-full justify-start gap-3 px-3">
              <div className="relative">
                <ScrollText className="h-5 w-5" />
                {hasUnseen && (
                  <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
                  </span>
                )}
              </div>
              <span className="flex-1 text-left">{text.changelog}</span>
              {hasUnseen && isMinorOrMajor && latestEntry && (
                <span className="bg-primary/10 text-primary rounded-full px-2 py-0.5 text-xs font-semibold">
                  v{latestEntry.version}
                </span>
              )}
            </Button>
          </Link>
        </div>
        <div>
          <Link
            href={Urls.featureRequest}
            target="_blank"
            className="hover:text-primary transition-colors duration-300">
            <Button
              variant="ghost"
              className="text-muted-foreground hover:text-foreground w-full justify-start gap-3">
              <MessageSquare className="h-5 w-5" />
              {text.featureRequest}
            </Button>
          </Link>
        </div>
        <div>
          <Link
            href={Urls.bugReport}
            target="_blank"
            className="hover:text-primary transition-colors duration-300">
            <Button
              variant="ghost"
              className="text-muted-foreground hover:text-foreground w-full justify-start gap-3">
              <Bug className="h-5 w-5" />
              {text.bugReport}
            </Button>
          </Link>
        </div>
        {/* Back to dashboard */}
        <Button
          variant="ghost"
          className="text-muted-foreground hover:text-foreground w-full justify-start gap-3"
          onClick={handleBackToDashboard}>
          <ArrowLeft className="h-5 w-5" />
          {text.backToDashboard}
        </Button>
        {/* Logout */}
        <Button
          variant="ghost"
          className="text-muted-foreground hover:text-foreground w-full justify-start gap-3"
          onClick={handleLogout}>
          <LogOut className="h-5 w-5" />
          {text.logout}
        </Button>
      </div>
    </>
  )

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="bg-card border-border hidden border-r lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col">
        <NavContent />
      </aside>

      {/* Mobile Header */}
      <header className="bg-card border-border fixed top-0 right-0 left-0 z-40 flex items-center justify-between border-b px-4 py-3 lg:hidden">
        <Link href="/" className="inline-block" aria-label={text.home}>
          <BrandMark className="w-28" imageClassName="drop-shadow-sm" priority />
        </Link>
        <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </header>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}>
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", damping: 25 }}
              className="bg-card fixed inset-y-0 left-0 flex w-64 flex-col"
              onClick={(e) => e.stopPropagation()}>
              <NavContent />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Spacer for mobile header */}
      <div className="h-16 lg:hidden" />
    </>
  )
}
