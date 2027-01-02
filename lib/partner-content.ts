import type { EventPhase, LocalizedText } from "@/lib/event-phase"

// Editable content of the partner search homepage, stored as "partner" inside the event phase config.
// Packages, prices and logos are not part of it, they always come from the CRM.
export interface PartnerContent {
  hero: {
    date: LocalizedText
    heading: LocalizedText
    headingAccent: LocalizedText
    description: LocalizedText
    // When participants can sign up, also shown on the registration page. Empty = hidden
    registration: LocalizedText
    // YYYY-MM-DD, target of the countdown. Its year is the edition new sponsors belong to
    eventDate: string
    hours: number
  }
  journey: {
    notice: LocalizedText
    searchHeading: LocalizedText
    searchDescription: LocalizedText
    // Also the number of lights on the mountain
    participants: number
    talentsHeading: LocalizedText
    talentsDescription: LocalizedText
    hoursHeading: LocalizedText
    hoursDescription: LocalizedText
    challengesHeading: LocalizedText
    challengesDescription: LocalizedText
    summitHeading: LocalizedText
    summitDescription: LocalizedText
  }
  // Photo fields hold the id of a gallery photo, empty = built-in photo
  photos: {
    enabled: boolean
    widePhoto: string
    wideHeading: LocalizedText
    wideDescription: LocalizedText
    heading: LocalizedText
    photo1: string
    caption1: LocalizedText
    photo2: string
    caption2: LocalizedText
    photo3: string
    caption3: LocalizedText
  }
  closing: {
    packagesHeading: LocalizedText
    packagesDescription: LocalizedText
    // Sponsors of the coming event, partner logos, sponsors of earlier events
    onBoardHeading: LocalizedText
    organisersHeading: LocalizedText
    partnersHeading: LocalizedText
    contactHeading: LocalizedText
    contactDescription: LocalizedText
  }
}

export const DEFAULT_PARTNER_CONTENT: PartnerContent = {
  hero: {
    date: { de: "22.–23. Oktober 2027", en: "22–23 October 2027" },
    heading: { de: "Der Hackathon für die", en: "The hackathon for" },
    headingAccent: { de: "Zentralschweiz", en: "Central Switzerland" },
    description: {
      de: "Zentral Hack bringt Bildung, Wirtschaft und Community zusammen. Gemeinsam treiben wir Innovation voran und fördern den Nachwuchs in der Region.",
      en: "Zentral Hack brings education, business and community together. Together we drive innovation and support young talent in the region."
    },
    registration: {
      de: "Sie möchten teilnehmen? Die Anmeldung öffnet am 1. August 2027 für alle.",
      en: "Would you like to take part? Registration opens for everyone on 1 August 2027."
    },
    eventDate: "2027-10-22",
    hours: 24
  },
  journey: {
    notice: {
      de: "Wir suchen noch Partner für Oktober 2027",
      en: "We are still looking for partners for October 2027"
    },
    searchHeading: { de: "Wir suchen noch Partner", en: "We are looking for partners" },
    searchDescription: {
      de: "Am 22. und 23. Oktober 2027 findet der nächste Zentral Hack statt. Dafür suchen wir Unternehmen und Institutionen, die mit uns Talente aus der Region fördern.",
      en: "The next Zentral Hack takes place on 22 and 23 October 2027. We are looking for companies and institutions that want to support talent from the region with us."
    },
    participants: 162,
    talentsHeading: { de: "Talente an einem Ort", en: "Talents in one place" },
    talentsDescription: {
      de: "So viele Lernende, Studierende und Fachleute waren 2026 dabei, in 42 Teams. Jedes Licht am Berg steht für eine Person, die Sie hier treffen könnten.",
      en: "That many apprentices, students and professionals took part in 2026, in 42 teams. Every light on the mountain stands for a person you could meet here."
    },
    hoursHeading: { de: "Stunden mittendrin", en: "Hours in the thick of it" },
    hoursDescription: {
      de: "Von Freitag bis Samstag arbeiten alle unter einem Dach. Sie lernen Menschen bei der Arbeit kennen, nicht bloss ihren Lebenslauf.",
      en: "From Friday to Saturday everyone works under one roof. You get to know people at work, not just their CV."
    },
    challengesHeading: { de: "Ihre Frage wird zum Projekt", en: "Your question becomes a project" },
    challengesDescription: {
      de: "2026 stammten die Challenges unter anderem von Victorinox, Suva, CSEM, Oneconsult, CashCtrl und den Kantonen Schwyz und Luzern. Vielleicht ist nächstes Mal Ihre dabei.",
      en: "In 2026 the challenges came from Victorinox, Suva, CSEM, Oneconsult, CashCtrl and the cantons of Schwyz and Lucerne, among others. Maybe yours will be there next time."
    },
    summitHeading: { de: "Ihr Name. Ganz oben.", en: "Your name. At the top." },
    summitDescription: {
      de: "Schreiben Sie Ihren Firmennamen auf die Fahne.",
      en: "Write your company name on the flag."
    }
  },
  photos: {
    enabled: true,
    widePhoto: "",
    wideHeading: { de: "Alle im selben Raum", en: "Everyone in the same room" },
    wideDescription: {
      de: "Eröffnung 2026 im Auditorium der HSLU in Rotkreuz.",
      en: "Opening 2026 in the auditorium of HSLU in Rotkreuz."
    },
    heading: { de: "Mittendrin", en: "Right in the middle" },
    photo1: "",
    caption1: { de: "Arbeit an den Challenges", en: "Working on the challenges" },
    photo2: "",
    caption2: { de: "Partnerwand am Empfang", en: "Partner wall at the reception" },
    photo3: "",
    caption3: { de: "Teams im Atelier", en: "Teams in the studio" }
  },
  closing: {
    packagesHeading: { de: "Drei Stufen zum Gipfel", en: "Three steps to the summit" },
    packagesDescription: {
      de: "Stand sind die Pakete von 2026. Dazu gibt es das flexible Support-Sponsoring, zum Beispiel mit Sachleistungen oder Medienreichweite.",
      en: "These are the packages from 2026. There is also flexible support sponsoring, for example with contributions in kind or media reach."
    },
    onBoardHeading: { de: "Schon an Bord für 2027", en: "Already on board for 2027" },
    organisersHeading: { de: "Unsere Partner", en: "Our partners" },
    partnersHeading: { de: "Sie waren schon dabei", en: "They were already part of it" },
    contactHeading: { de: "Gehen wir zusammen hoch?", en: "Shall we climb together?" },
    contactDescription: {
      de: "Schreiben Sie uns, wir besprechen die Details persönlich.",
      en: "Write to us and we will discuss the details in person."
    }
  }
}

// Keeps every stored value whose type matches the default and fills the rest with the default
function parseLike<T>(value: unknown, fallback: T): T {
  if (fallback && typeof fallback === "object") {
    const raw = value && typeof value === "object" ? (value as Record<string, unknown>) : {}
    return Object.fromEntries(
      Object.entries(fallback).map(([key, entry]) => [key, parseLike(raw[key], entry)])
    ) as T
  }
  if (typeof fallback === "number") {
    return (typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : fallback) as T
  }
  return (typeof value === typeof fallback ? value : fallback) as T
}

export function parsePartnerContent(value: unknown): PartnerContent {
  return parseLike(value, DEFAULT_PARTNER_CONTENT)
}

// Calendar days from today (Swiss time) until the date, null once it has started or if the date is invalid
export function daysUntil(date: string, now: Date = new Date()): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zurich" }).format(now)
  const days = Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000)
  return days > 0 ? days : null
}

// Year of the hackathon whose sponsors a phase shows. The recap looks back at the last event that started, the other
// phases are about the one on eventDate. The event takes place every year.
export function editionOfPhase(phase: EventPhase, eventDate: string, now: Date = new Date()): number {
  const year = Number.parseInt(eventDate, 10) || now.getFullYear()
  return phase === "post" && daysUntil(eventDate, now) !== null ? year - 1 : year
}

// The steps of the climb. Packages are matched by their CRM name, others (e.g. Platin) are not offered here.
export const PARTNER_TIERS = [
  { step: "bronze", names: ["bronze"] },
  { step: "silver", names: ["silber", "silver"] },
  { step: "gold", names: ["gold"] }
] as const
export type PartnerTierStep = (typeof PARTNER_TIERS)[number]["step"]
