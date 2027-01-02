"use client"

import { useEffect, useRef, useState } from "react"
import Image, { type StaticImageData } from "next/image"
import { useLanguage } from "@/lib/language-context"
import { eventPhotoSrc, localize } from "@/lib/event-phase"
import { type PartnerContent } from "@/lib/partner-content"
import { cn } from "@/lib/utils"
import auditorium from "@/assets/partner/auditorium.jpg"
import work from "@/assets/partner/work.jpg"
import reception from "@/assets/partner/reception.jpg"
import studio from "@/assets/partner/studio.jpg"
import { useReducedMotion } from "./use-reduced-motion"
import styles from "./partner.module.css"

// Gallery photo chosen in the admin panel, or the built-in one if none is set or it was deleted
function Photo({ photoId, fallback, alt }: { photoId: string; fallback: StaticImageData; alt: string }) {
  const [failedId, setFailedId] = useState<string | null>(null)
  const src = photoId && photoId !== failedId ? eventPhotoSrc(photoId) : fallback
  return (
    <Image
      src={src}
      alt={alt}
      width={fallback.width}
      height={fallback.height}
      onError={() => setFailedId(photoId)}
    />
  )
}

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const smooth = (value: number) => {
  const t = clamp(value)
  return t * t * (3 - 2 * t)
}

// Photo that grows to the full width while scrolling
function WidePhoto({ content }: { content: PartnerContent["photos"] }) {
  const { language } = useLanguage()
  const reducedMotion = useReducedMotion()
  const sectionRef = useRef<HTMLElement>(null)
  const heading = localize(content.wideHeading, language)
  const description = localize(content.wideDescription, language)

  useEffect(() => {
    const section = sectionRef.current
    const figure = section?.querySelector("figure")
    const image = section?.querySelector("img")
    const caption = section?.querySelector("figcaption")
    if (reducedMotion || !section || !figure || !image || !caption) return

    let frame = 0
    const update = () => {
      frame = 0
      const top = section.getBoundingClientRect().top
      const t = smooth((window.innerHeight * 0.35 - top) / (window.innerHeight * 1.05))
      const rest = 1 - t
      const side = window.innerWidth < 800 ? 8 : 22
      figure.style.clipPath = `inset(${18 * rest}% ${side * rest}% round ${12 * rest}px)`
      image.style.transform = `scale(${1 + 0.12 * rest})`
      caption.style.opacity = String(smooth((t - 0.6) / 0.35))
    }
    // At most one update per frame, and none while the photo is off screen
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        window.addEventListener("scroll", schedule, { passive: true })
      } else {
        window.removeEventListener("scroll", schedule)
      }
      schedule()
    })
    observer.observe(section)
    window.addEventListener("resize", schedule)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      figure.style.clipPath = ""
      image.style.transform = ""
      caption.style.opacity = ""
    }
  }, [reducedMotion])

  return (
    <section ref={sectionRef} className={styles.wide} aria-labelledby="wide-heading">
      <div className={styles.wideStage}>
        <figure>
          <Photo photoId={content.widePhoto} fallback={auditorium} alt={description || heading} />
          <figcaption>
            <h2 id="wide-heading">{heading}</h2>
            <p>{description}</p>
          </figcaption>
        </figure>
      </div>
    </section>
  )
}

export function PartnerPhotos({ content }: { content: PartnerContent["photos"] }) {
  const { language } = useLanguage()
  const photos = [
    { id: content.photo1, caption: localize(content.caption1, language), fallback: work },
    { id: content.photo2, caption: localize(content.caption2, language), fallback: reception },
    { id: content.photo3, caption: localize(content.caption3, language), fallback: studio }
  ]

  return (
    <>
      <WidePhoto content={content} />
      <section className={cn(styles.band, styles.white)} id="insights" aria-labelledby="insights-heading">
        <h2 id="insights-heading">{localize(content.heading, language)}</h2>
        <div className={styles.photos}>
          {photos.map((photo, index) => (
            <figure key={index}>
              <Photo photoId={photo.id} fallback={photo.fallback} alt={photo.caption} />
              <figcaption>{photo.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </>
  )
}
