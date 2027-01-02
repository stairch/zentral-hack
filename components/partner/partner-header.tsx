"use client"

import { useEffect, useState, type RefObject } from "react"
import Link from "next/link"
import { Menu, X } from "lucide-react"
import { BrandMark } from "@/components/brand-mark"
import { useAuth } from "@/lib/auth-context"
import { useLanguage } from "@/lib/language-context"
import styles from "./partner.module.css"

const copy = {
  de: {
    nav: "Hauptnavigation",
    home: "Zentral Hack, zum Seitenanfang",
    insights: "Einblicke",
    packages: "Pakete",
    partners: "Partner",
    contact: "Partner werden",
    dashboard: "Dashboard",
    profile: "Mein Profil",
    login: "Login",
    openMenu: "Menü öffnen",
    closeMenu: "Menü schliessen",
    switchLanguage: "Switch to English",
    otherLanguage: "EN"
  },
  en: {
    nav: "Main navigation",
    home: "Zentral Hack, back to top",
    insights: "Insights",
    packages: "Packages",
    partners: "Partners",
    contact: "Become a partner",
    dashboard: "Dashboard",
    profile: "My profile",
    login: "Login",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    switchLanguage: "Auf Deutsch wechseln",
    otherLanguage: "DE"
  }
} as const

// headerRef: the journey sets data-tone and data-backdrop on it while scrolling, without re-rendering
export function PartnerHeader({
  headerRef,
  notice,
  showInsights,
  showPackages,
  showPartners
}: {
  headerRef: RefObject<HTMLElement | null>
  notice: string
  showInsights: boolean
  showPackages: boolean
  showPartners: boolean
}) {
  const { language, setLanguage } = useLanguage()
  const { user, isLoading } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const text = copy[language]

  useEffect(() => {
    if (!menuOpen) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false)
    }
    window.addEventListener("keydown", closeOnEscape)
    return () => window.removeEventListener("keydown", closeOnEscape)
  }, [menuOpen])

  const links = [
    ...(showInsights ? [{ href: "#insights", label: text.insights }] : []),
    ...(showPackages ? [{ href: "#packages", label: text.packages }] : []),
    ...(showPartners ? [{ href: "#partners", label: text.partners }] : [])
  ]
  // Sponsors, admins and category admins can sign in during this phase
  const accountLink = !isLoading && (
    <Link
      href={user ? "/dashboard" : "/auth/login"}
      className={styles.navLink}
      onClick={() => setMenuOpen(false)}>
      {!user ? text.login : user.role === "sponsor" ? text.profile : text.dashboard}
    </Link>
  )

  return (
    <header ref={headerRef} className={styles.header} data-tone="light" data-backdrop="">
      {notice && (
        <a className={styles.notice} href="#search">
          {notice}
        </a>
      )}
      <div className={styles.bar}>
        <a href="#start" aria-label={text.home} className={styles.logo}>
          <BrandMark variant="dark" className={styles.logoDark} priority />
          <BrandMark variant="light" className={styles.logoLight} priority />
        </a>
        <nav className={styles.nav} aria-label={text.nav}>
          {links.map((link) => (
            <a key={link.href} href={link.href} className={styles.navLink}>
              {link.label}
            </a>
          ))}
          {accountLink}
          <button
            type="button"
            className={styles.language}
            onClick={() => setLanguage(language === "de" ? "en" : "de")}
            aria-label={text.switchLanguage}
            lang={language === "de" ? "en" : "de"}>
            {text.otherLanguage}
          </button>
          <a className={styles.button} href="#contact">
            {text.contact}
          </a>
          <button
            type="button"
            className={styles.menuToggle}
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="partner-menu"
            aria-label={menuOpen ? text.closeMenu : text.openMenu}>
            {menuOpen ? <X aria-hidden /> : <Menu aria-hidden />}
          </button>
        </nav>
      </div>
      {menuOpen && (
        <div id="partner-menu" className={styles.menu}>
          {links.map((link) => (
            <a key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
              {link.label}
            </a>
          ))}
          {accountLink}
        </div>
      )}
    </header>
  )
}
