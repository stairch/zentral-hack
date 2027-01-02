"use client"

import { useEffect, useState, type FormEvent, type ReactNode } from "react"
import { Check, Circle, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Emails } from "@/lib/constants"
import { useLanguage } from "@/lib/language-context"
import {
  isSponsorFieldLocked,
  isValidWebsite,
  type SponsorDetailsField,
  type SponsorProfileData,
  type SponsorRequestDetails
} from "@/lib/sponsor-request"
import { getSponsorPackageByLanguage, type SponsorPackage } from "@/lib/sponsorship-packages"
import { emailSchema } from "@/lib/validation"
import { SponsorLogoField } from "./sponsor-logo-field"

const NO_PACKAGE = "none"

const copy = {
  de: {
    sections: {
      company: {
        title: "Firma",
        text: "So stellen wir Sie auf unserer Website vor, sobald die Partnerschaft bestätigt ist."
      },
      contact: { title: "Ansprechperson", text: "Mit dieser Person klären wir alles Weitere." },
      request: { title: "Partnerschaft", text: "Welches Paket Sie interessiert und was Sie sich wünschen." },
      billing: {
        title: "Rechnung",
        text: "Dahin schicken wir die Rechnung. Nur unser Team sieht diese Angaben."
      }
    },
    fields: {
      companyName: "Firma",
      websiteUrl: "Website",
      contactName: "Name",
      contactFunction: "Funktion",
      email: "E-Mail",
      phone: "Telefon",
      interestedIn: "Paket",
      message: "Nachricht an uns",
      billingAddress: "Rechnungsadresse",
      billingEmail: "E-Mail für Rechnungen",
      billingReference: "Referenz oder Bestellnummer"
    },
    hints: {
      email: "Ihre Login-Adresse ändern Sie unter «Konto»."
    },
    undecided: "Noch offen",
    lockedPublished: "Diese Angaben sind auf unserer Website sichtbar. Für Änderungen schreiben Sie uns an",
    lockedConfirmed: "Das haben wir gemeinsam festgelegt. Für Änderungen schreiben Sie uns an",
    errors: {
      required: "Bitte ausfüllen.",
      email: "Bitte geben Sie eine gültige E-Mail-Adresse an, zum Beispiel name@firma.ch.",
      website: "Bitte geben Sie eine gültige Adresse an, zum Beispiel www.firma.ch."
    },
    checklist: "Das fehlt uns noch",
    checklistDone: "Ihr Profil ist vollständig",
    checklistCount: (done: number, total: number) => `${done} von ${total} Angaben vorhanden`,
    checks: {
      logo: "Logo",
      websiteUrl: "Website",
      phone: "Telefon",
      billingAddress: "Rechnungsadresse"
    },
    complete: "vorhanden",
    agreedPackage: "Vereinbartes Paket",
    help: "Fragen zur Partnerschaft?",
    unsaved: "Sie haben ungespeicherte Änderungen.",
    save: "Speichern",
    sendRequest: "Anfrage senden",
    discard: "Verwerfen",
    saved: "Gespeichert",
    sent: "Anfrage gesendet",
    changed:
      "Der Stand Ihrer Anfrage hat sich geändert. Bitte prüfen Sie Ihre Angaben und speichern Sie nochmals.",
    failed: "Ihre Angaben konnten nicht gespeichert werden. Bitte versuchen Sie es nochmals."
  },
  en: {
    sections: {
      company: {
        title: "Company",
        text: "This is how we present you on our website once the partnership is confirmed."
      },
      contact: { title: "Contact person", text: "We discuss everything else with this person." },
      request: { title: "Partnership", text: "Which package interests you and what you have in mind." },
      billing: { title: "Invoice", text: "Where we send the invoice. Only our team sees these details." }
    },
    fields: {
      companyName: "Company",
      websiteUrl: "Website",
      contactName: "Name",
      contactFunction: "Role",
      email: "Email",
      phone: "Phone",
      interestedIn: "Package",
      message: "Message to us",
      billingAddress: "Billing address",
      billingEmail: "Email for invoices",
      billingReference: "Reference or order number"
    },
    hints: {
      email: "You change your sign-in address under “Account”."
    },
    undecided: "Not decided yet",
    lockedPublished: "These details are visible on our website. To change them, write to",
    lockedConfirmed: "We agreed on this together. To change it, write to",
    errors: {
      required: "Please fill this in.",
      email: "Please enter a valid email address, for example name@company.ch.",
      website: "Please enter a valid address, for example www.company.ch."
    },
    checklist: "What we still need",
    checklistDone: "Your profile is complete",
    checklistCount: (done: number, total: number) => `${done} of ${total} details provided`,
    checks: {
      logo: "Logo",
      websiteUrl: "Website",
      phone: "Phone",
      billingAddress: "Billing address"
    },
    complete: "provided",
    agreedPackage: "Agreed package",
    help: "Questions about the partnership?",
    unsaved: "You have unsaved changes.",
    save: "Save",
    sendRequest: "Send request",
    discard: "Discard",
    saved: "Saved",
    sent: "Request sent",
    changed: "The status of your request has changed. Please check your details and save again.",
    failed: "Your details could not be saved. Please try again."
  }
} as const

const CHECKS = ["logo", "websiteUrl", "phone", "billingAddress"] as const
const REQUIRED: readonly SponsorDetailsField[] = ["companyName", "contactName", "email"]

function Section({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section className="border-border grid gap-x-10 gap-y-5 border-b py-8 first:pt-0 last:border-0 xl:grid-cols-[13rem_minmax(0,1fr)]">
      <div>
        <h3 className="text-violet font-display text-lg font-bold">{title}</h3>
        <p className="text-muted-foreground mt-1 max-w-prose text-sm">{text}</p>
      </div>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">{children}</div>
    </section>
  )
}

// draft holds only what was changed, so a refresh in the background never overwrites what someone is typing
export function SponsorProfileForm({
  data,
  packages,
  accountEmail,
  draft,
  onDraftChange,
  onSaved,
  onConflict
}: {
  data: SponsorProfileData
  packages: SponsorPackage[]
  accountEmail: string
  draft: Partial<SponsorRequestDetails>
  onDraftChange: (draft: Partial<SponsorRequestDetails>) => void
  onSaved: (data: SponsorProfileData) => void
  onConflict: () => void
}) {
  const { language } = useLanguage()
  const text = copy[language]
  const { request } = data
  const status = request?.status ?? null
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Partial<Record<SponsorDetailsField, string>>>({})

  const savedValue = (field: SponsorDetailsField) =>
    request ? request[field] : field === "email" ? accountEmail : ""
  const isLocked = (field: SponsorDetailsField | "logo") => isSponsorFieldLocked(field, status)
  const value = (field: SponsorDetailsField) =>
    isLocked(field) ? savedValue(field) : (draft[field] ?? savedValue(field))
  const changed = (Object.keys(draft) as SponsorDetailsField[]).filter(
    (field) => !isLocked(field) && draft[field] !== savedValue(field)
  )
  const isDirty = changed.length > 0

  useEffect(() => {
    if (!isDirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [isDirty])

  const errorOf = (field: SponsorDetailsField): string | undefined => {
    const current = value(field).trim()
    if (REQUIRED.includes(field) && !current) return text.errors.required
    if (
      (field === "email" || field === "billingEmail") &&
      current &&
      !emailSchema.safeParse(current).success
    ) {
      return text.errors.email
    }
    if (field === "websiteUrl" && current && !isValidWebsite(current)) return text.errors.website
  }

  const change = (field: SponsorDetailsField, next: string) => {
    onDraftChange({ ...draft, [field]: next })
    if (errors[field]) setErrors({ ...errors, [field]: undefined })
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return
    const fields = request ? changed : [...new Set([...REQUIRED, ...changed])]
    const found = fields.filter((field) => errorOf(field))
    setErrors(Object.fromEntries(found.map((field) => [field, errorOf(field)])))
    if (found.length > 0) {
      document.getElementById(`sponsor-${found[0]}`)?.focus()
      return
    }

    setSaving(true)
    try {
      const res = await fetch("/api/sponsor/request", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(Object.fromEntries(fields.map((field) => [field, value(field)])))
      })
      if (res.status === 409) {
        toast.error(text.changed)
        onConflict()
        return
      }
      if (!res.ok) throw new Error(`Status ${res.status}`)
      onSaved((await res.json()).data)
      onDraftChange({})
      toast.success(request ? text.saved : text.sent)
    } catch (error) {
      console.error("[Sponsor Profile]", error)
      toast.error(text.failed)
    } finally {
      setSaving(false)
    }
  }

  const fieldProps = (field: SponsorDetailsField) => ({
    id: `sponsor-${field}`,
    value: value(field),
    disabled: isLocked(field),
    required: REQUIRED.includes(field),
    "aria-invalid": !!errors[field],
    "aria-describedby": errors[field] ? `sponsor-${field}-note` : undefined,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      change(field, event.target.value)
  })

  const field = (name: SponsorDetailsField, control: ReactNode, wide = false, hint?: string) => (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <Label htmlFor={`sponsor-${name}`} className="mb-2">
        {text.fields[name]}
      </Label>
      {control}
      {errors[name] ? (
        <p id={`sponsor-${name}-note`} className="text-destructive mt-1.5 text-sm">
          {errors[name]}
        </p>
      ) : (
        hint && !isLocked(name) && <p className="text-muted-foreground mt-1.5 text-sm">{hint}</p>
      )}
    </div>
  )

  const lockNote = (note: string) => (
    <p className="bg-secondary/40 rounded-md p-3 text-sm sm:col-span-2">
      {note}{" "}
      <a href={`mailto:${Emails.sponsoringZentralHack}`} className="font-medium underline underline-offset-4">
        {Emails.sponsoringZentralHack}
      </a>
      .
    </p>
  )

  const isComplete = (check: (typeof CHECKS)[number]) =>
    check === "logo" ? !!request?.hasLogo : !!savedValue(check)
  const completed = CHECKS.filter(isComplete).length
  const agreedPackage = packages.find((pkg) => pkg.id === request?.tier)
  const isAgreed = status === "confirmed" || status === "published"

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <form onSubmit={handleSubmit} noValidate className="min-w-0">
        <Section {...text.sections.company}>
          {status === "published" && lockNote(text.lockedPublished)}
          <div className="sm:col-span-2">
            <SponsorLogoField request={request} locked={isLocked("logo")} onSaved={onSaved} />
          </div>
          {field(
            "companyName",
            <Input {...fieldProps("companyName")} maxLength={200} autoComplete="organization" />
          )}
          {field(
            "websiteUrl",
            <Input
              {...fieldProps("websiteUrl")}
              type="url"
              maxLength={240}
              autoComplete="url"
              placeholder="www.firma.ch"
            />
          )}
        </Section>

        <Section {...text.sections.contact}>
          {field("contactName", <Input {...fieldProps("contactName")} maxLength={200} autoComplete="name" />)}
          {field(
            "contactFunction",
            <Input {...fieldProps("contactFunction")} maxLength={100} autoComplete="organization-title" />
          )}
          {field(
            "email",
            <Input {...fieldProps("email")} type="email" maxLength={255} autoComplete="email" />,
            false,
            text.hints.email
          )}
          {field("phone", <Input {...fieldProps("phone")} type="tel" maxLength={20} autoComplete="tel" />)}
        </Section>

        <Section {...text.sections.request}>
          {isAgreed && lockNote(text.lockedConfirmed)}
          {field(
            "interestedIn",
            <Select
              value={value("interestedIn") || NO_PACKAGE}
              onValueChange={(next) => change("interestedIn", next === NO_PACKAGE ? "" : next)}
              disabled={isLocked("interestedIn")}>
              <SelectTrigger id="sponsor-interestedIn" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_PACKAGE}>{text.undecided}</SelectItem>
                {packages.map((pkg) => (
                  <SelectItem key={pkg.id} value={pkg.id}>
                    {getSponsorPackageByLanguage(pkg, language).name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {field("message", <Textarea {...fieldProps("message")} maxLength={5000} rows={4} />, true)}
        </Section>

        <Section {...text.sections.billing}>
          {field(
            "billingAddress",
            <Textarea
              {...fieldProps("billingAddress")}
              maxLength={500}
              rows={4}
              autoComplete="billing street-address"
            />,
            true
          )}
          {field(
            "billingEmail",
            <Input
              {...fieldProps("billingEmail")}
              type="email"
              maxLength={255}
              autoComplete="billing email"
            />
          )}
          {field("billingReference", <Input {...fieldProps("billingReference")} maxLength={100} />)}
        </Section>

        {(isDirty || !request) && (
          <div className="bg-background border-border sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-3 border-t py-4">
            {isDirty && <p className="text-muted-foreground mr-auto text-sm">{text.unsaved}</p>}
            {isDirty && (
              <Button
                type="button"
                variant="ghost"
                disabled={saving}
                onClick={() => {
                  onDraftChange({})
                  setErrors({})
                }}>
                {text.discard}
              </Button>
            )}
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="animate-spin" />}
              {request ? text.save : text.sendRequest}
            </Button>
          </div>
        )}
      </form>

      <aside className="order-first space-y-8 lg:sticky lg:top-6 lg:order-none lg:self-start">
        {status !== "rejected" && (
          <div>
            <h3 className="font-display text-violet text-lg font-bold">
              {completed === CHECKS.length ? text.checklistDone : text.checklist}
            </h3>
            <p className="text-muted-foreground mt-1 text-sm">
              {text.checklistCount(completed, CHECKS.length)}
            </p>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 lg:grid-cols-1">
              {CHECKS.map((check) => (
                <li key={check}>
                  {isComplete(check) ? (
                    <span className="text-muted-foreground flex items-center gap-2.5 py-1.5 text-sm">
                      <Check className="size-4 shrink-0 text-green-700" aria-hidden />
                      {text.checks[check]}
                      <span className="sr-only">{text.complete}</span>
                    </span>
                  ) : isLocked(check) || (check === "logo" && !request) ? (
                    <span className="flex items-center gap-2.5 py-1.5 text-sm">
                      <Circle className="text-muted-foreground size-4 shrink-0" aria-hidden />
                      {text.checks[check]}
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="text-violet flex cursor-pointer items-center gap-2.5 py-1.5 text-left text-sm font-medium underline-offset-4 hover:underline"
                      onClick={() => document.getElementById(`sponsor-${check}`)?.focus()}>
                      <Circle className="size-4 shrink-0" aria-hidden />
                      {text.checks[check]}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
        {isAgreed && agreedPackage && (
          <div>
            <h3 className="text-sm font-medium">{text.agreedPackage}</h3>
            <p className="font-display text-violet text-xl font-bold">
              {getSponsorPackageByLanguage(agreedPackage, language).name}
            </p>
          </div>
        )}
        <div className="hidden text-sm lg:block">
          <p className="font-medium">{text.help}</p>
          <a
            href={`mailto:${Emails.sponsoringZentralHack}`}
            className="text-violet break-words underline underline-offset-4">
            {Emails.sponsoringZentralHack}
          </a>
        </div>
      </aside>
    </div>
  )
}
