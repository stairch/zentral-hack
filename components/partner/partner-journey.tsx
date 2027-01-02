"use client"

import { Fragment, useEffect, useRef, useState, type ReactNode, type RefObject } from "react"
import { useLanguage } from "@/lib/language-context"
import { localize } from "@/lib/event-phase"
import { type PartnerContent } from "@/lib/partner-content"
import { type PartnerPackage } from "@/lib/partner-server"
import { getSponsorPackageByLanguage, getSponsorPackagePriceLabel } from "@/lib/sponsorship-packages"
import { cn } from "@/lib/utils"
import type { JourneyStepId, MountainScene } from "./mountain-scene"
import { useReducedMotion } from "./use-reduced-motion"
import styles from "./partner.module.css"

const copy = {
  de: {
    daysLeft: (days: number) => (days === 1 ? "Tag bis zum Start" : "Tage bis zum Start"),
    hours: "Stunden hacken",
    contact: "Partner werden",
    packages: "Pakete ansehen",
    flagLabel: "Ihre Firma",
    flagPlaceholder: "Muster AG",
    flagAction: "Mit diesem Namen anfragen"
  },
  en: {
    daysLeft: (days: number) => (days === 1 ? "Day until the start" : "Days until the start"),
    hours: "Hours of hacking",
    contact: "Become a partner",
    packages: "View packages",
    flagLabel: "Your company",
    flagPlaceholder: "Example Ltd",
    flagAction: "Send a request with this name"
  }
} as const

// More lights than this no longer fit on the mountain
const MAX_LIGHTS = 400

function Step({ id, className, children }: { id: JourneyStepId; className?: string; children: ReactNode }) {
  return (
    <section id={id} data-step={id} className={cn(styles.step, className)}>
      <div className={styles.panel}>{children}</div>
    </section>
  )
}

export function PartnerJourney({
  content,
  daysLeft,
  packages,
  flagName,
  onFlagNameChange,
  headerRef
}: {
  content: PartnerContent
  daysLeft: number | null
  packages: PartnerPackage[]
  flagName: string
  onFlagNameChange: (name: string) => void
  headerRef: RefObject<HTMLElement | null>
}) {
  const { language } = useLanguage()
  const text = copy[language]
  const { hero, journey } = content
  const registration = localize(hero.registration, language)
  const reducedMotion = useReducedMotion()
  // loading: text only, scene: 3D is running, static: 3D is not available
  const [mode, setMode] = useState<"loading" | "scene" | "static">("loading")
  const still = reducedMotion || mode === "static"

  const journeyRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const startAnchorRef = useRef<HTMLDivElement>(null)
  const countRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<MountainScene | null>(null)

  const flagText = flagName.trim() || text.flagLabel
  const flagTextRef = useRef(flagText)
  const participants = Math.min(journey.participants, MAX_LIGHTS)
  const stepKey = packages.map((pkg) => pkg.step).join()

  useEffect(() => {
    let cancelled = false
    const root = journeyRef.current
    const stage = stageRef.current
    const startAnchor = startAnchorRef.current
    if (!root || !stage || !startAnchor) return

    const start = async () => {
      try {
        const { createMountainScene } = await import("./mountain-scene")
        if (cancelled) return
        const scene = await createMountainScene({
          stage,
          journey: root,
          steps: [...root.querySelectorAll<HTMLElement>("[data-step]")].map((element) => ({
            id: element.dataset.step as JourneyStepId,
            element
          })),
          startAnchor,
          participants,
          flagText: flagTextRef.current,
          reducedMotion,
          onDaylightChange: (isDay) => {
            root.dataset.daylight = String(isDay)
            window.dispatchEvent(new Event("scroll"))
          },
          onCount: (count) => {
            // The number in the text may be higher than the number of lights
            const shown = participants ? Math.round((count / participants) * journey.participants) : 0
            if (countRef.current) countRef.current.textContent = String(shown)
          },
          onContextLost: () => {
            sceneRef.current?.dispose()
            sceneRef.current = null
            setMode("static")
          }
        })
        if (cancelled) return scene.dispose()
        sceneRef.current = scene
        // May have changed while the scene was loading
        scene.setFlagText(flagTextRef.current)
        setMode("scene")
      } catch (error) {
        console.error("[Partner] 3D scene is not available:", error)
        if (!cancelled) setMode("static")
      }
    }
    void start()

    return () => {
      cancelled = true
      sceneRef.current?.dispose()
      sceneRef.current = null
      delete root.dataset.daylight
      setMode("loading")
    }
  }, [participants, journey.participants, reducedMotion, stepKey])

  useEffect(() => {
    flagTextRef.current = flagText
    sceneRef.current?.setFlagText(flagText)
  }, [flagText])

  useEffect(() => {
    sceneRef.current?.measure()
  }, [language])

  // Header colors follow the background behind it
  useEffect(() => {
    const update = () => {
      const header = headerRef.current
      const root = journeyRef.current
      if (!header || !root) return
      const startStep = root.querySelector<HTMLElement>("[data-step=start]")
      const daylight = root.dataset.daylight
      const isLight =
        mode === "scene" && !still && daylight
          ? daylight === "true"
          : window.scrollY < (startStep?.offsetHeight ?? 0) - 90
      const isPast = window.scrollY > root.offsetHeight - window.innerHeight * 0.9
      const tone = isLight ? "light" : isPast ? "solid" : "clear"
      if (header.dataset.tone !== tone) header.dataset.tone = tone
      header.toggleAttribute("data-backdrop", mode !== "scene" || still)
    }
    update()
    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [headerRef, mode, still])

  return (
    <div ref={journeyRef} className={styles.journey} data-mode={mode} data-still={still ? "" : undefined}>
      <div ref={stageRef} className={styles.stage} aria-hidden="true">
        {mode === "static" && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/branding/mountain.svg" alt="" className={styles.fallback} />
        )}
      </div>
      <div className={styles.steps}>
        <Step id="start" className={styles.start}>
          <span className={styles.date}>{localize(hero.date, language)}</span>
          <h1>
            {localize(hero.heading, language)} <span>{localize(hero.headingAccent, language)}</span>
          </h1>
          <p>{localize(hero.description, language)}</p>
          {registration && <p className={styles.registration}>{registration}</p>}
          <div ref={startAnchorRef}>
            <dl className={styles.numbers}>
              {daysLeft !== null && (
                <div>
                  <dt>{text.daysLeft(daysLeft)}</dt>
                  <dd>{daysLeft}</dd>
                </div>
              )}
              {hero.hours > 0 && (
                <div>
                  <dt>{text.hours}</dt>
                  <dd>{hero.hours}</dd>
                </div>
              )}
            </dl>
          </div>
          {still && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/branding/mountain.svg" alt="" className={styles.still} />
          )}
        </Step>

        <Step id="search">
          <h2>{localize(journey.searchHeading, language)}</h2>
          <p>{localize(journey.searchDescription, language)}</p>
          <div className={styles.actions}>
            <a className={styles.button} href="#contact">
              {text.contact}
            </a>
            {packages.length > 0 && (
              <a className={cn(styles.button, styles.outline)} href="#packages">
                {text.packages}
              </a>
            )}
          </div>
        </Step>

        <Step id="talents">
          {/* Counts up visually, screen readers get the final number */}
          <div className={styles.huge} aria-hidden="true" ref={countRef}>
            {journey.participants}
          </div>
          <h2 className={styles.calm}>
            <span className="sr-only">{journey.participants} </span>
            {localize(journey.talentsHeading, language)}
          </h2>
          <p>{localize(journey.talentsDescription, language)}</p>
        </Step>

        <Step id="hours">
          <div className={styles.huge} aria-hidden="true">
            {hero.hours}
          </div>
          <h2 className={styles.calm}>
            <span className="sr-only">{hero.hours} </span>
            {localize(journey.hoursHeading, language)}
          </h2>
          <p>{localize(journey.hoursDescription, language)}</p>
        </Step>

        <Step id="challenges">
          <h2>{localize(journey.challengesHeading, language)}</h2>
          <p>{localize(journey.challengesDescription, language)}</p>
        </Step>

        {packages.map((pkg) => {
          const localized = getSponsorPackageByLanguage(pkg, language)
          const price = getSponsorPackagePriceLabel(pkg, language)
          return (
            <Step key={pkg.id} id={pkg.step}>
              <h2>{localized.name}</h2>
              {price && <p className={styles.price}>{price}</p>}
              <p>{localized.short_description || localized.description}</p>
              <ul className={styles.benefits}>
                {localized.benefits.slice(0, 3).map((benefit) => (
                  <li key={benefit}>{benefit}</li>
                ))}
              </ul>
            </Step>
          )
        })}

        <Step id="summit">
          <h2>
            {/* One sentence per line */}
            {localize(journey.summitHeading, language)
              .split(/(?<=\.)\s+/)
              .map((sentence, index) => (
                <Fragment key={index}>
                  {index > 0 && <br />}
                  {sentence}
                </Fragment>
              ))}
          </h2>
          <p>{localize(journey.summitDescription, language)}</p>
          <div className={styles.flagField}>
            <label htmlFor="flag-name">{text.flagLabel}</label>
            <input
              id="flag-name"
              maxLength={22}
              autoComplete="organization"
              placeholder={text.flagPlaceholder}
              value={flagName}
              onChange={(event) => onFlagNameChange(event.target.value)}
            />
          </div>
          <div className={styles.actions}>
            <a className={styles.button} href="#contact">
              {text.flagAction}
            </a>
          </div>
        </Step>
      </div>
    </div>
  )
}
