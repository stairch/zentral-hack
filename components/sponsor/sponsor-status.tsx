"use client"

import { Check, Flag, X } from "lucide-react"
import { Emails } from "@/lib/constants"
import { useLanguage } from "@/lib/language-context"
import type { SponsorProfileData, SponsorStatus } from "@/lib/sponsor-request"
import { cn } from "@/lib/utils"

const ROUTE = ["new", "contacted", "confirmed", "published"] as const

// Height of each stop on the slope in percent, and the same points as SVG coordinates (one column per stop)
const HEIGHTS = [16, 38, 60, 88]
const POINTS = HEIGHTS.map((height, index) => `${12.5 + index * 25},${100 - height}`)

const copy = {
  de: {
    route: "Stand Ihrer Anfrage",
    stops: {
      new: "Anfrage eingegangen",
      contacted: "Im Gespräch",
      confirmed: "Partnerschaft bestätigt",
      published: "Auf der Website"
    },
    done: "erledigt",
    current: "aktueller Stand",
    status: {
      none: {
        heading: "Noch keine Anfrage",
        text: "Füllen Sie Ihr Firmenprofil aus und speichern Sie es. Damit geht Ihre Anfrage an unser Team."
      },
      new: {
        heading: "Ihre Anfrage ist bei uns",
        text: "Wir schauen sie an und melden uns bei Ihnen. Ergänzen Sie in der Zwischenzeit Ihr Firmenprofil."
      },
      contacted: {
        heading: "Wir sind im Gespräch",
        text: "Gemeinsam klären wir Paket und Details. Ihre Angaben können Sie hier laufend anpassen."
      },
      confirmed: {
        heading: "Ihre Partnerschaft ist bestätigt",
        text: "Als Nächstes kommt Ihr Logo auf unsere Website. Dafür brauchen wir Ihr Logo und Ihre Website."
      },
      published: {
        heading: "Ihre Firma ist auf unserer Website",
        text: "Besucherinnen und Besucher sehen jetzt Ihr Logo. Danke, dass Sie dabei sind!"
      },
      rejected: {
        heading: "Diesmal kommt keine Partnerschaft zustande",
        text: "Danke für Ihr Interesse. Bei Fragen schreiben Sie uns an"
      }
    },
    closed: "Anfrage abgeschlossen"
  },
  en: {
    route: "Status of your request",
    stops: {
      new: "Request received",
      contacted: "In discussion",
      confirmed: "Partnership confirmed",
      published: "On the website"
    },
    done: "done",
    current: "current status",
    status: {
      none: {
        heading: "No request yet",
        text: "Fill in and save your company profile. This sends your request to our team."
      },
      new: {
        heading: "We received your request",
        text: "We are looking at it and will contact you. In the meantime, complete your company profile."
      },
      contacted: {
        heading: "We are in discussion",
        text: "Together we settle the package and the details. You can update your information here at any time."
      },
      confirmed: {
        heading: "Your partnership is confirmed",
        text: "Next, your logo goes on our website. For this we need your logo and website."
      },
      published: {
        heading: "Your company is on our website",
        text: "Visitors can now see your logo. Thank you for being part of it!"
      },
      rejected: {
        heading: "There will be no partnership this time",
        text: "Thank you for your interest. If you have questions, write to"
      }
    },
    closed: "Request closed"
  }
} as const

// The status of a request as a route up the mountain of the partner page
export function SponsorStatusRoute({ data }: { data: SponsorProfileData }) {
  const { language } = useLanguage()
  const text = copy[language]
  const status = data.request?.status ?? null
  const isRejected = status === "rejected"
  const current = text.status[status ?? "none"]
  const position = ROUTE.findIndex((stop) => stop === status)

  // The latest time a status was reached. Older requests have no date for every step.
  const dateOf = (stop: SponsorStatus) => {
    const entry = data.history.findLast((item) => item.status === stop)
    return (
      entry &&
      new Date(entry.createdAt).toLocaleDateString(language === "en" ? "en-CH" : "de-CH", {
        day: "numeric",
        month: "long",
        year: "numeric"
      })
    )
  }

  return (
    <div>
      <div role="status" className="max-w-2xl">
        <h2 className="font-display text-yellow text-3xl leading-tight font-bold text-balance sm:text-4xl">
          {current.heading}
        </h2>
        <p className="mt-3 text-base leading-relaxed text-white/90 sm:text-lg">
          {current.text}
          {isRejected && (
            <>
              {" "}
              <a href={`mailto:${Emails.sponsoringZentralHack}`} className="underline underline-offset-4">
                {Emails.sponsoringZentralHack}
              </a>
              .
            </>
          )}
        </p>
      </div>

      {isRejected ? (
        <p className="flex items-center gap-3 py-8 text-sm text-white/90">
          <span className="flex size-8 items-center justify-center rounded-full bg-white/15">
            <X className="size-4" aria-hidden />
          </span>
          {text.closed}
          {dateOf("rejected") && `, ${dateOf("rejected")}`}
        </p>
      ) : (
        <div className="relative mt-8 md:mt-0">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden
            className="absolute inset-x-0 bottom-0 hidden h-56 w-full overflow-visible md:block">
            {/* The slope runs out beyond both sides, the header clips it at the edge of the screen */}
            <polygon points={`-60,100 ${POINTS.join(" ")} 190,100`} className="fill-white/10" />
            <polyline
              points={POINTS.join(" ")}
              fill="none"
              strokeWidth={2}
              strokeDasharray="5 6"
              vectorEffect="non-scaling-stroke"
              className="stroke-light-violet"
            />
            {position > 0 && (
              <polyline
                points={POINTS.slice(0, position + 1).join(" ")}
                fill="none"
                strokeWidth={3}
                vectorEffect="non-scaling-stroke"
                className="stroke-yellow"
              />
            )}
          </svg>
          <ol
            aria-label={text.route}
            className="relative flex flex-col pb-8 md:grid md:h-72 md:grid-cols-4 md:items-end md:pb-0">
            {ROUTE.map((stop, index) => {
              const isDone = index < position || status === "published"
              const isCurrent = index === position
              const date = index <= position ? dateOf(stop) : undefined
              return (
                <li
                  key={stop}
                  aria-current={isCurrent ? "step" : undefined}
                  style={{ "--height": `${HEIGHTS[index] * 2.24}px` } as React.CSSProperties}
                  className="relative flex gap-4 pb-6 last:pb-0 md:block md:h-full md:pb-0">
                  {index < ROUTE.length - 1 && (
                    <span
                      aria-hidden
                      className={cn(
                        "absolute top-8 bottom-0 left-4 w-0.5 -translate-x-1/2 md:hidden",
                        index < position ? "bg-yellow" : "bg-light-violet/40"
                      )}
                    />
                  )}
                  <span
                    aria-hidden
                    className={cn(
                      "relative flex size-8 shrink-0 items-center justify-center rounded-full border-2 md:absolute md:bottom-(--height) md:left-1/2 md:-translate-x-1/2 md:translate-y-1/2",
                      isDone || isCurrent
                        ? "border-yellow bg-yellow text-violet"
                        : "border-light-violet bg-violet text-light-violet",
                      isCurrent && "ring-yellow/30 ring-4"
                    )}>
                    {stop === "published" ? (
                      <Flag className="size-4" />
                    ) : isDone ? (
                      <Check className="size-4" strokeWidth={3} />
                    ) : (
                      <span className="size-2 rounded-full bg-current" />
                    )}
                  </span>
                  {/* Above the marker, so the text never crosses the slope */}
                  <span className="pt-1 md:absolute md:inset-x-2 md:bottom-[calc(var(--height)+1.75rem)] md:pt-0 md:text-center">
                    <span className={cn("block font-semibold", !isDone && !isCurrent && "text-light-violet")}>
                      {stop === "new" && !status ? text.status.none.heading : text.stops[stop]}
                    </span>
                    {date && <span className="text-light-violet block text-sm">{date}</span>}
                    {(isDone || isCurrent) && (
                      <span className="sr-only">{isCurrent ? text.current : text.done}</span>
                    )}
                  </span>
                </li>
              )
            })}
          </ol>
        </div>
      )}
    </div>
  )
}
