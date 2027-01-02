"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { motion, AnimatePresence } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { X, CheckCircle2, Loader2, Check } from "lucide-react"
import { useLanguage } from "@/lib/language-context"
import {
  getSponsorPackageByLanguage,
  getSponsorPackagePriceLabel,
  type SponsorPackage
} from "@/lib/sponsorship-packages"
import { getContrastForegroundColor } from "@/lib/helpers"
import { useAuth } from "@/lib/auth-context"
import { useSponsorRequest } from "@/lib/use-sponsor-request"
import { passwordSchema } from "@/lib/validation"

interface FormData {
  companyName: string
  contactName: string
  email: string
  phone: string
  interestedIn: string
  message: string
}

interface SponsorshipModalProps {
  isOpen: boolean
  onClose: () => void
  allPackages: SponsorPackage[]
  selectedPackage?: SponsorPackage | null
}

const copy = {
  de: {
    title: "Sponsoring anfragen",
    description: "Du siehst die Details des gewählten Pakets und kannst uns direkt eine Anfrage schicken.",
    successTitle: "Danke für deine Anfrage!",
    sentDescription:
      "Wir empfehlen dir, jetzt dein Partnerprofil zu erstellen. Dort siehst du jederzeit den Status deiner Anfrage und kannst Logo, Firmenangaben und Rechnungsadresse ergänzen.",
    createProfileButton: "Profil erstellen",
    laterHint: "Lieber später? Wähle dann beim Login «Passwort vergessen» und gib diese E-Mail-Adresse ein:",
    passwordTitle: "Partnerprofil erstellen",
    passwordDescription: (email: string) =>
      `Leg ein Passwort fest. Du meldest dich damit und mit ${email} an.`,
    codeTitle: "E-Mail bestätigen",
    codeDescription: (email: string) =>
      `Wir haben einen Code an ${email} geschickt. Gib ihn ein, um dein Partnerprofil zu öffnen.`,
    codeLabel: "Code aus der E-Mail",
    verifyButton: "Profil öffnen",
    resendButton: "Neuen Code senden",
    existsDescription:
      "Für diese E-Mail-Adresse gibt es bereits ein Konto, deshalb haben wir kein neues erstellt. Wir melden uns per E-Mail bei dir.",
    loginButton: "Anmelden",
    signedInTitle: "Du hast bereits ein Partnerprofil",
    signedInDescription: "Dort siehst du den Status deiner Anfrage und kannst deine Angaben anpassen.",
    profileButton: "Zum Profil",
    passwordLabel: "Passwort",
    passwordHint: "Mindestens 12 Zeichen mit Grossbuchstabe, Zahl und Sonderzeichen.",
    savePasswordButton: "Passwort festlegen",
    passwordInvalid:
      "Das Passwort braucht 12 Zeichen, einen Grossbuchstaben, eine Zahl und ein Sonderzeichen.",
    packageSwitchLabel: "Paket wechseln",
    interestedLabel: "Interessiert an",
    companyNameLabel: "Firmenname *",
    companyNamePlaceholder: "Dein Unternehmen",
    contactNameLabel: "Kontaktperson *",
    contactNamePlaceholder: "Dein Name",
    emailLabel: "E-Mail *",
    emailPlaceholder: "deine@email.ch",
    phoneLabel: "Telefon",
    phonePlaceholder: "+41 XX XXX XX XX",
    messageLabel: "Nachricht",
    messagePlaceholder: "Weitere Informationen...",
    submitButton: "Anfrage senden",
    submitLoading: "Wird gesendet...",
    packageNotSelected: "Kein Paket gewählt",
    packagePriceOnRequest: "Preis auf Anfrage",
    errors: {
      failed: "Die Anfrage konnte nicht gesendet werden. Bitte versuche es nochmals.",
      tooMany: "Zu viele Versuche. Bitte warte etwas und versuche es nochmals.",
      profileFailed:
        "Das Profil konnte nicht erstellt werden. Deine Anfrage ist trotzdem bei uns. Bitte versuche es nochmals.",
      emailFailed: "Der Code konnte nicht verschickt werden. Fordere bitte einen neuen an.",
      codeInvalid: "Der Code ist falsch oder abgelaufen."
    }
  },
  en: {
    title: "Request sponsorship",
    description: "You can see the details of the selected package and send us a request directly.",
    successTitle: "Thanks for your request!",
    sentDescription:
      "We recommend creating your partner profile now. It always shows the status of your request and lets you add your logo, company details and billing address.",
    createProfileButton: "Create profile",
    laterHint:
      "Prefer to do it later? Choose “Forgot password” on the login page and enter this email address:",
    passwordTitle: "Create partner profile",
    passwordDescription: (email: string) => `Choose a password. You will sign in with it and ${email}.`,
    codeTitle: "Confirm your email",
    codeDescription: (email: string) => `We sent a code to ${email}. Enter it to open your partner profile.`,
    codeLabel: "Code from the email",
    verifyButton: "Open profile",
    resendButton: "Send a new code",
    existsDescription:
      "There is already an account for this email address, so we did not create a new one. We will contact you by email.",
    loginButton: "Sign in",
    signedInTitle: "You already have a partner profile",
    signedInDescription: "It shows the status of your request and lets you update your details.",
    profileButton: "Open profile",
    passwordLabel: "Password",
    passwordHint: "At least 12 characters with an uppercase letter, a number and a special character.",
    savePasswordButton: "Set password",
    passwordInvalid:
      "The password needs 12 characters, an uppercase letter, a number and a special character.",
    packageSwitchLabel: "Switch package",
    interestedLabel: "Interested in",
    companyNameLabel: "Company name *",
    companyNamePlaceholder: "Your company",
    contactNameLabel: "Contact person *",
    contactNamePlaceholder: "Your name",
    emailLabel: "E-mail *",
    emailPlaceholder: "you@example.com",
    phoneLabel: "Phone",
    phonePlaceholder: "+41 XX XXX XX XX",
    messageLabel: "Message",
    messagePlaceholder: "Additional information...",
    submitButton: "Send request",
    submitLoading: "Sending...",
    packageNotSelected: "No package selected",
    packagePriceOnRequest: "Price on request",
    errors: {
      failed: "The request could not be sent. Please try again.",
      tooMany: "Too many attempts. Please wait a moment and try again.",
      profileFailed: "The profile could not be created. We still have your request. Please try again.",
      emailFailed: "The code could not be sent. Please request a new one.",
      codeInvalid: "The code is wrong or has expired."
    }
  }
} as const

const emptyForm: FormData = {
  companyName: "",
  contactName: "",
  email: "",
  phone: "",
  interestedIn: "",
  message: ""
}

export function SponsorshipModal({
  isOpen,
  onClose,
  allPackages,
  selectedPackage: initialPackage
}: SponsorshipModalProps) {
  const [formData, setFormData] = useState<FormData>(emptyForm)
  const [password, setPassword] = useState("")
  const [passwordInvalid, setPasswordInvalid] = useState(false)
  const [code, setCode] = useState("")
  const { user } = useAuth()
  const request = useSponsorRequest()
  const { language } = useLanguage()
  const text = copy[language]
  const [activePackageId, setActivePackageId] = useState<string | null>(null)

  const activePackage = activePackageId
    ? (allPackages.find((pkg) => pkg.id === activePackageId) ?? null)
    : null
  const localizedActivePackage = activePackage ? getSponsorPackageByLanguage(activePackage, language) : null
  const activePackagePrice = localizedActivePackage
    ? getSponsorPackagePriceLabel(localizedActivePackage, language)
    : null

  useEffect(() => {
    if (!isOpen) return
    const pkg = initialPackage ?? allPackages[0] ?? null
    setActivePackageId(pkg?.id ?? null)
    setFormData((current) => ({
      ...current,
      interestedIn: pkg?.id ?? current.interestedIn
    }))
  }, [isOpen, initialPackage, allPackages])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSelectPackage = (pkg: SponsorPackage) => {
    setActivePackageId(pkg.id)
    setFormData((current) => ({ ...current, interestedIn: pkg.id }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await request.submit({ ...formData, email: formData.email.trim() })
  }

  const handlePassword = (e: React.FormEvent) => {
    e.preventDefault()
    const isInvalid = !passwordSchema.safeParse(password).success
    setPasswordInvalid(isInvalid)
    if (isInvalid) document.getElementById("sponsor-password")?.focus()
    else void request.createProfile(password)
  }

  const handleClose = () => {
    onClose()
    // Once the request is sent, the next opening starts with an empty form
    if (request.step !== "form") {
      request.reset()
      setFormData(emptyForm)
      setPassword("")
      setPasswordInvalid(false)
      setCode("")
    }
  }

  // What replaces the form once the request is sent
  const messages = {
    sent: { title: text.successTitle, description: text.sentDescription },
    password: { title: text.passwordTitle, description: text.passwordDescription(request.email) },
    code: { title: text.codeTitle, description: text.codeDescription(request.email) },
    exists: { title: text.successTitle, description: text.existsDescription }
  }
  const message = request.step !== "form" && messages[request.step]

  const errorMessage = request.error && (
    <p role="alert" className="text-destructive text-sm">
      {text.errors[request.error]}
    </p>
  )

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 z-40 bg-black/50"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-4 z-50 m-auto max-h-[90vh] max-w-3xl overflow-y-auto">
            <Card className="rounded-xl shadow-2xl">
              {/* Header */}
              <CardHeader className="relative border-b pb-4">
                <Button variant="ghost" size="icon" onClick={handleClose} className="absolute top-4 right-4">
                  <X className="h-5 w-5" />
                </Button>
                <CardTitle className="text-2xl">{text.title}</CardTitle>
                <CardDescription>{text.description}</CardDescription>
              </CardHeader>

              {/* Content */}
              <CardContent className="pt-6">
                {message ? (
                  <motion.div
                    key={request.step}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="py-8 text-center">
                    {(request.step === "sent" || request.step === "exists") && (
                      <CheckCircle2 className="mx-auto mb-4 h-16 w-16 text-green-500" />
                    )}
                    <h3 className="mb-2 text-xl font-semibold">{message.title}</h3>
                    <p className="text-muted-foreground mx-auto max-w-md" role="status">
                      {message.description}
                    </p>
                    {request.step === "sent" ? (
                      <>
                        <Button
                          type="button"
                          onClick={request.choosePassword}
                          className="mt-6 h-10 bg-[#530A5D] text-white hover:bg-[#530A5D]/90">
                          {text.createProfileButton}
                        </Button>
                        <p className="text-muted-foreground mx-auto mt-6 max-w-md text-sm">
                          {text.laterHint} <strong className="break-words">{request.email}</strong>
                        </p>
                      </>
                    ) : request.step === "password" ? (
                      <form
                        className="mx-auto mt-6 max-w-sm space-y-4 text-left"
                        onSubmit={handlePassword}
                        noValidate>
                        {/* Lets password managers save the password together with the email */}
                        <input type="email" autoComplete="username" value={request.email} readOnly hidden />
                        <div className="space-y-2">
                          <Label htmlFor="sponsor-password">{text.passwordLabel}</Label>
                          <Input
                            id="sponsor-password"
                            type="password"
                            autoFocus
                            autoComplete="new-password"
                            maxLength={72}
                            value={password}
                            onChange={(e) => {
                              setPassword(e.target.value)
                              setPasswordInvalid(false)
                            }}
                            required
                            aria-invalid={passwordInvalid}
                            aria-describedby="sponsor-password-hint"
                          />
                          <p
                            id="sponsor-password-hint"
                            className={
                              passwordInvalid ? "text-destructive text-xs" : "text-muted-foreground text-xs"
                            }>
                            {passwordInvalid ? text.passwordInvalid : text.passwordHint}
                          </p>
                        </div>
                        {errorMessage}
                        <Button
                          type="submit"
                          disabled={request.busy}
                          className="h-10 w-full bg-[#530A5D] text-white hover:bg-[#530A5D]/90">
                          {text.savePasswordButton}
                        </Button>
                      </form>
                    ) : request.step === "code" ? (
                      <form
                        className="mx-auto mt-6 max-w-sm space-y-4"
                        onSubmit={(e) => {
                          e.preventDefault()
                          void request.verify(code)
                        }}>
                        <div className="space-y-2 text-left">
                          <Label htmlFor="sponsor-code">{text.codeLabel}</Label>
                          <Input
                            id="sponsor-code"
                            autoFocus
                            autoComplete="one-time-code"
                            maxLength={6}
                            value={code}
                            onChange={(e) => setCode(e.target.value.toUpperCase())}
                            className="text-center font-mono text-xl"
                          />
                        </div>
                        {errorMessage}
                        <div className="grid gap-2">
                          <Button
                            type="submit"
                            disabled={request.busy || code.trim().length !== 6}
                            className="h-10 bg-[#530A5D] text-white hover:bg-[#530A5D]/90">
                            {text.verifyButton}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            disabled={request.busy}
                            onClick={() => {
                              setCode("")
                              void request.resend()
                            }}>
                            {text.resendButton}
                          </Button>
                        </div>
                      </form>
                    ) : (
                      <Button asChild className="mt-6 h-10 bg-[#530A5D] text-white hover:bg-[#530A5D]/90">
                        <Link href="/auth/login">{text.loginButton}</Link>
                      </Button>
                    )}
                  </motion.div>
                ) : (
                  <div className="space-y-6">
                    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
                      <div
                        className="rounded-xl border border-neutral-200 p-5"
                        style={{
                          backgroundColor: `${localizedActivePackage?.color}12`
                        }}>
                        <div className="mb-4 flex flex-wrap items-center gap-2">
                          <p className="text-xs font-semibold tracking-[0.2em] uppercase">
                            {localizedActivePackage?.name}
                          </p>
                          {activePackagePrice && (
                            <span
                              className="rounded-full border border-current/15 px-2.5 py-0.5 text-xs font-medium"
                              style={{
                                backgroundColor: localizedActivePackage?.color,
                                color: getContrastForegroundColor(localizedActivePackage?.color || ""),
                                borderColor: `color-mix(${localizedActivePackage?.color} 100%, black 20%)`
                              }}>
                              {activePackagePrice === "Price on request" ||
                              activePackagePrice === "Preis auf Anfrage"
                                ? text.packagePriceOnRequest
                                : activePackagePrice}
                            </span>
                          )}
                        </div>
                        {localizedActivePackage?.short_description && (
                          <h3 className="mb-2 text-xl font-semibold hyphens-auto" lang={language}>
                            {localizedActivePackage.short_description}
                          </h3>
                        )}
                        <p className="text-muted-foreground mb-5 text-sm leading-relaxed">
                          {localizedActivePackage?.description}
                        </p>
                        <div className="space-y-2">
                          {localizedActivePackage?.benefits.map((benefit) => (
                            <div key={benefit} className="flex items-start gap-2 text-sm">
                              <Check
                                className="mt-0.5 h-4 w-4 shrink-0"
                                style={{
                                  color: `color-mix(${localizedActivePackage?.color} 100%, black 20%)`
                                }}
                              />
                              <span>{benefit}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <Label className="text-sm">{text.packageSwitchLabel}</Label>
                        <div className="grid gap-2">
                          {allPackages.map((pkg) => {
                            const localizedPkg = getSponsorPackageByLanguage(pkg, language)
                            const packageColor = localizedPkg.color || "#530A5D"
                            const packagePriceLabel = getSponsorPackagePriceLabel(localizedPkg, language)

                            return (
                              <button
                                key={pkg.id}
                                type="button"
                                onClick={() => handleSelectPackage(pkg)}
                                className="text-muted-foreground cursor-pointer rounded-lg border border-neutral-200 px-4 py-3 text-left text-xs transition-all"
                                style={{
                                  backgroundColor:
                                    activePackageId === pkg.id ? `${packageColor}12` : "transparent"
                                }}>
                                <span
                                  className="py-0.2 rounded-full border border-current/15 px-1.5 text-xs font-semibold"
                                  style={{
                                    backgroundColor: packageColor,
                                    color: getContrastForegroundColor(packageColor),
                                    borderColor: `color-mix(${packageColor} 100%, black 20%)`
                                  }}>
                                  {localizedPkg.name}
                                </span>
                                {localizedPkg.short_description && (
                                  <p className="mt-2">{localizedPkg.short_description}</p>
                                )}
                                {packagePriceLabel && (
                                  <p className="mt-2 font-semibold">{packagePriceLabel}</p>
                                )}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </div>

                    {user?.role === "sponsor" ? (
                      <div className="py-4 text-center">
                        <h3 className="mb-2 text-xl font-semibold">{text.signedInTitle}</h3>
                        <p className="text-muted-foreground">{text.signedInDescription}</p>
                        <Button asChild className="mt-6 h-10 bg-[#530A5D] text-white hover:bg-[#530A5D]/90">
                          <Link href="/dashboard">{text.profileButton}</Link>
                        </Button>
                      </div>
                    ) : (
                      <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <div className="space-y-2">
                            <Label htmlFor="companyName" className="text-sm">
                              {text.companyNameLabel}
                            </Label>
                            <Input
                              id="companyName"
                              name="companyName"
                              value={formData.companyName}
                              onChange={handleChange}
                              required
                              placeholder={text.companyNamePlaceholder}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="contactName" className="text-sm">
                              {text.contactNameLabel}
                            </Label>
                            <Input
                              id="contactName"
                              name="contactName"
                              value={formData.contactName}
                              onChange={handleChange}
                              required
                              placeholder={text.contactNamePlaceholder}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <div className="space-y-2">
                            <Label htmlFor="email" className="text-sm">
                              {text.emailLabel}
                            </Label>
                            <Input
                              id="email"
                              name="email"
                              type="email"
                              value={formData.email}
                              onChange={handleChange}
                              required
                              placeholder={text.emailPlaceholder}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="phone" className="text-sm">
                              {text.phoneLabel}
                            </Label>
                            <Input
                              id="phone"
                              name="phone"
                              type="tel"
                              maxLength={20}
                              value={formData.phone}
                              onChange={handleChange}
                              placeholder={text.phonePlaceholder}
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-sm">{text.interestedLabel}</Label>
                          <Input value={localizedActivePackage?.name ?? text.packageNotSelected} readOnly />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="message" className="text-sm">
                            {text.messageLabel}
                          </Label>
                          <Textarea
                            id="message"
                            name="message"
                            value={formData.message}
                            onChange={handleChange}
                            placeholder={text.messagePlaceholder}
                            rows={3}
                          />
                        </div>

                        {errorMessage}

                        <Button
                          type="submit"
                          disabled={request.busy || !formData.interestedIn}
                          className="h-10 w-full bg-[#530A5D] text-white hover:bg-[#530A5D]/90">
                          {request.busy ? <Loader2 className="h-4 w-4 animate-spin" /> : text.submitButton}
                        </Button>
                      </form>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
