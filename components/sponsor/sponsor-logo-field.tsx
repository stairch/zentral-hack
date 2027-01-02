"use client"

import { useRef, useState } from "react"
import Image from "next/image"
import { ImageUp, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { srcWithVersion } from "@/lib/helpers"
import { useLanguage } from "@/lib/language-context"
import type { SponsorProfileData, SponsorProfileRequest } from "@/lib/sponsor-request"

// Vercel rejects larger request bodies
const MAX_BYTES = 4 * 1024 * 1024
const TYPES = ["image/png", "image/jpeg", "image/webp"]

const copy = {
  de: {
    label: "Logo",
    hint: "PNG, JPG oder WEBP, höchstens 4 MB. Am besten mit transparentem Hintergrund.",
    saveFirst: "Speichern Sie zuerst Ihre Firmenangaben, danach können Sie das Logo hochladen.",
    upload: "Logo hochladen",
    replace: "Logo ersetzen",
    remove: "Entfernen",
    alt: (name: string) => `Logo von ${name}`,
    uploaded: "Logo gespeichert",
    removed: "Logo entfernt",
    wrongType: "Bitte wählen Sie eine PNG-, JPG- oder WEBP-Datei.",
    tooLarge: "Die Datei ist grösser als 4 MB. Bitte wählen Sie eine kleinere.",
    failed: "Das Logo konnte nicht gespeichert werden. Bitte versuchen Sie es nochmals."
  },
  en: {
    label: "Logo",
    hint: "PNG, JPG or WEBP, up to 4 MB. Ideally with a transparent background.",
    saveFirst: "Save your company details first, then you can upload the logo.",
    upload: "Upload logo",
    replace: "Replace logo",
    remove: "Remove",
    alt: (name: string) => `Logo of ${name}`,
    uploaded: "Logo saved",
    removed: "Logo removed",
    wrongType: "Please choose a PNG, JPG or WEBP file.",
    tooLarge: "The file is larger than 4 MB. Please choose a smaller one.",
    failed: "The logo could not be saved. Please try again."
  }
} as const

export function SponsorLogoField({
  request,
  locked,
  onSaved
}: {
  request: SponsorProfileRequest | null
  locked: boolean
  onSaved: (data: SponsorProfileData) => void
}) {
  const { language } = useLanguage()
  const text = copy[language]
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const save = async (file: File | null) => {
    if (file && !TYPES.includes(file.type)) return void toast.error(text.wrongType)
    if (file && file.size > MAX_BYTES) return void toast.error(text.tooLarge)

    setBusy(true)
    try {
      let body: FormData | undefined
      if (file) {
        body = new FormData()
        body.append("file", file)
      }
      const res = await fetch("/api/sponsor/logo", {
        method: file ? "POST" : "DELETE",
        credentials: "include",
        body
      })
      if (!res.ok) throw new Error(`Status ${res.status}`)
      onSaved((await res.json()).data)
      toast.success(file ? text.uploaded : text.removed)
    } catch (error) {
      console.error("[Sponsor Logo]", error)
      toast.error(text.failed)
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  return (
    <div>
      <p className="text-sm font-medium" id="sponsor-logo-label">
        {text.label}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-4">
        <div className="bg-muted flex h-24 w-48 items-center justify-center rounded-md p-3">
          {request?.hasLogo ? (
            <Image
              src={srcWithVersion(`/api/sponsor-logo?id=${request.id}`, request.updatedAt)}
              alt={text.alt(request.companyName)}
              width={300}
              height={100}
              className="max-h-full w-auto max-w-full object-contain"
            />
          ) : (
            <ImageUp className="text-muted-foreground size-6" aria-hidden />
          )}
        </div>
        {request && !locked && (
          <div className="flex flex-wrap gap-2">
            <input
              ref={inputRef}
              type="file"
              accept={TYPES.join(",")}
              className="hidden"
              aria-labelledby="sponsor-logo-label"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void save(file)
              }}
            />
            <Button
              id="sponsor-logo"
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => inputRef.current?.click()}>
              {busy && <Loader2 className="animate-spin" />}
              {request.hasLogo ? text.replace : text.upload}
            </Button>
            {request.hasLogo && (
              <Button type="button" variant="ghost" disabled={busy} onClick={() => void save(null)}>
                {text.remove}
              </Button>
            )}
          </div>
        )}
      </div>
      {!locked && (
        <p className="text-muted-foreground mt-2 text-sm">{request ? text.hint : text.saveFirst}</p>
      )}
    </div>
  )
}
