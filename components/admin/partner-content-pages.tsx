"use client"

import { useEffect, useState } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { ConfigPageLayout, LocalizedField, useConfigSection } from "@/components/admin/recap-content-pages"
import { useLanguage } from "@/lib/language-context"
import { cn } from "@/lib/utils"
import { eventPhotoSrc, type EventPhoto, type LocalizedText } from "@/lib/event-phase"
import { type PartnerContent } from "@/lib/partner-content"

const copy = {
  de: {
    hero: { heading: "HERO", subtitle: "Einstiegsbereich der Partnersuche-Startseite" },
    journey: { heading: "AUFSTIEG", subtitle: "Texte entlang der 3D-Bergfahrt" },
    photos: { heading: "FOTOS", subtitle: "Bilder und Bildlegenden der Partnersuche-Startseite" },
    closing: {
      heading: "PAKETE & KONTAKT",
      subtitle:
        "Texte rund um Pakete, Logos und Formular. Pakete und Logos selbst verwaltest du unter Sponsoren und Partner-Logos. Ob ein Sponsor als neu oder früher gilt, bestimmt seine Austragung."
    },
    noPhoto: "Kein Foto",
    photoHint:
      "Zur Auswahl stehen die Fotos aus Website Content → Rückblick → Galerie. Ohne ausgewähltes Foto wird der Bereich nicht angezeigt.",
    unsaved: "Ungespeicherte Änderungen",
    german: "Deutsch",
    english: "Englisch",
    save: "Speichern",
    saveSuccess: "Einstellungen gespeichert",
    saveError: "Fehler beim Speichern",
    loadError: "Fehler beim Laden"
  },
  en: {
    hero: { heading: "HERO", subtitle: "Opening section of the partner search homepage" },
    journey: { heading: "CLIMB", subtitle: "Texts along the 3D mountain climb" },
    photos: { heading: "PHOTOS", subtitle: "Pictures and captions of the partner search homepage" },
    closing: {
      heading: "PACKAGES & CONTACT",
      subtitle:
        "Texts around packages, logos and the form. The packages and logos themselves are managed in Sponsors and Partner Logos. The edition of a sponsor decides whether it counts as new or earlier."
    },
    noPhoto: "No photo",
    photoHint:
      "You can choose from the photos in Website Content → Recap → Gallery. Areas without a selected photo are not shown.",
    unsaved: "Unsaved changes",
    german: "German",
    english: "English",
    save: "Save",
    saveSuccess: "Settings saved",
    saveError: "Failed to save",
    loadError: "Failed to load"
  }
} as const

type Section = keyof PartnerContent
interface Field {
  key: string
  type: "text" | "textarea" | "number" | "date" | "switch" | "photo"
  label: LocalizedText
}

const field = (key: string, type: Field["type"], de: string, en: string): Field => ({
  key,
  type,
  label: { de, en }
})

const FIELDS: Record<Section, Field[]> = {
  hero: [
    field("date", "text", "Datumszeile", "Date line"),
    field("heading", "text", "Titel", "Title"),
    field("headingAccent", "text", "Titel (hervorgehoben)", "Title (highlighted)"),
    field("description", "textarea", "Beschreibung", "Description"),
    field(
      "registration",
      "text",
      "Hinweis zur Anmeldung für Teilnehmende (leer = ausgeblendet)",
      "Registration notice for participants (empty = hidden)"
    ),
    field("eventDate", "date", "Startdatum für den Countdown", "Start date for the countdown"),
    field("hours", "number", "Stunden hacken", "Hours of hacking")
  ],
  journey: [
    field(
      "notice",
      "text",
      "Hinweisleiste ganz oben (leer = ausgeblendet)",
      "Notice bar at the top (empty = hidden)"
    ),
    field("searchHeading", "text", "Partnersuche: Titel", "Partner search: title"),
    field("searchDescription", "textarea", "Partnersuche: Text", "Partner search: text"),
    field(
      "participants",
      "number",
      "Anzahl Talente (Lichter am Berg)",
      "Number of talents (lights on the mountain)"
    ),
    field("talentsHeading", "text", "Talente: Titel", "Talents: title"),
    field("talentsDescription", "textarea", "Talente: Text", "Talents: text"),
    field("hoursHeading", "text", "Stunden: Titel", "Hours: title"),
    field("hoursDescription", "textarea", "Stunden: Text", "Hours: text"),
    field("challengesHeading", "text", "Challenges: Titel", "Challenges: title"),
    field("challengesDescription", "textarea", "Challenges: Text", "Challenges: text"),
    field("summitHeading", "text", "Gipfel: Titel", "Summit: title"),
    field("summitDescription", "textarea", "Gipfel: Text", "Summit: text")
  ],
  photos: [
    field("enabled", "switch", "Fotos anzeigen", "Show photos"),
    field("widePhoto", "photo", "Grosses Foto", "Large photo"),
    field("wideHeading", "text", "Grosses Foto: Titel", "Large photo: title"),
    field("wideDescription", "text", "Grosses Foto: Text", "Large photo: text"),
    field("heading", "text", "Einblicke: Titel", "Insights: title"),
    field("photo1", "photo", "Foto 1 (gross)", "Photo 1 (large)"),
    field("caption1", "text", "Foto 1: Legende", "Photo 1: caption"),
    field("photo2", "photo", "Foto 2", "Photo 2"),
    field("caption2", "text", "Foto 2: Legende", "Photo 2: caption"),
    field("photo3", "photo", "Foto 3", "Photo 3"),
    field("caption3", "text", "Foto 3: Legende", "Photo 3: caption")
  ],
  closing: [
    field("packagesHeading", "text", "Pakete: Titel", "Packages: title"),
    field("packagesDescription", "textarea", "Pakete: Text", "Packages: text"),
    field("onBoardHeading", "text", "Neue Sponsoren: Titel", "New sponsors: title"),
    field("organisersHeading", "text", "Partner-Logos: Titel", "Partner logos: title"),
    field("partnersHeading", "text", "Frühere Sponsoren: Titel", "Earlier sponsors: title"),
    field("contactHeading", "text", "Kontakt: Titel", "Contact: title"),
    field("contactDescription", "textarea", "Kontakt: Text", "Contact: text")
  ]
}

function PhotoPicker({
  label,
  value,
  onChange,
  photos,
  text
}: {
  label: string
  value: string
  onChange: (photoId: string) => void
  photos: EventPhoto[]
  text: (typeof copy)[keyof typeof copy]
}) {
  const optionClass = (selected: boolean) =>
    cn(
      "h-16 w-24 cursor-pointer overflow-hidden rounded-md border-2 text-xs",
      selected ? "border-violet ring-violet ring-1" : "border-border"
    )
  return (
    <div className="space-y-2" role="group" aria-label={label}>
      <Label>{label}</Label>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={!value}
          onClick={() => onChange("")}
          className={optionClass(!value)}>
          {text.noPhoto}
        </button>
        {photos.map((photo, index) => (
          <button
            key={photo.id}
            type="button"
            aria-pressed={value === photo.id}
            aria-label={photo.caption || `${label} ${index + 1}`}
            onClick={() => onChange(photo.id)}
            className={optionClass(value === photo.id)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={eventPhotoSrc(photo.id, "thumbnail")} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  )
}

// One editor for all sections, the form is built from the field list above
export function PartnerContentPage({ section }: { section: Section }) {
  const { language } = useLanguage()
  const text = copy[language]
  const state = useConfigSection("partner", text)
  const values = state.draft[section] as unknown as Record<string, LocalizedText | string | number | boolean>
  const [photos, setPhotos] = useState<EventPhoto[]>([])

  useEffect(() => {
    if (section !== "photos") return
    const load = async () => {
      try {
        const res = await fetch("/api/admin/event-photos", { credentials: "include" })
        if (!res.ok) return
        const json = await res.json()
        setPhotos(json.data?.photos ?? [])
      } catch {
        // The picker then only offers "no photo"
      }
    }
    void load()
  }, [section])

  const setValue = (key: string, value: LocalizedText | string | number | boolean) =>
    state.update({ [section]: { ...values, [key]: value } } as Partial<PartnerContent>)

  return (
    <ConfigPageLayout
      heading={text[section].heading}
      subtitle={text[section].subtitle}
      shownIn="partner"
      text={text}
      state={state}>
      {section === "photos" && <p className="text-muted-foreground text-sm">{text.photoHint}</p>}
      {FIELDS[section].map(({ key, type, label }) => {
        const id = `partner-${section}-${key}`
        const value = values[key]
        switch (type) {
          case "text":
          case "textarea":
            return (
              <LocalizedField
                key={key}
                id={id}
                label={label[language]}
                value={value as LocalizedText}
                onChange={(next) => setValue(key, next)}
                multiline={type === "textarea"}
                text={text}
              />
            )
          case "photo":
            return (
              <PhotoPicker
                key={key}
                label={label[language]}
                value={value as string}
                onChange={(next) => setValue(key, next)}
                photos={photos}
                text={text}
              />
            )
          case "switch":
            return (
              <div key={key} className="flex items-center gap-3">
                <Switch id={id} checked={value as boolean} onCheckedChange={(next) => setValue(key, next)} />
                <Label htmlFor={id}>{label[language]}</Label>
              </div>
            )
          default:
            return (
              <div key={key} className="space-y-2">
                <Label htmlFor={id}>{label[language]}</Label>
                <Input
                  id={id}
                  type={type}
                  min={type === "number" ? 0 : undefined}
                  className="max-w-xs"
                  value={value as string | number}
                  onChange={(event) =>
                    setValue(
                      key,
                      type === "number"
                        ? Math.max(0, Number.parseInt(event.target.value, 10) || 0)
                        : event.target.value
                    )
                  }
                />
              </div>
            )
        }
      })}
    </ConfigPageLayout>
  )
}
