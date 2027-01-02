"use client"

import { useRef, useState, type FormEvent, type ReactNode } from "react"
import Link from "next/link"
import { useAuth } from "@/lib/auth-context"
import { useLanguage } from "@/lib/language-context"
import { Emails } from "@/lib/constants"
import { localize } from "@/lib/event-phase"
import { type PartnerContent } from "@/lib/partner-content"
import { type PartnerPackage } from "@/lib/partner-server"
import { getSponsorPackageByLanguage } from "@/lib/sponsorship-packages"
import { useSponsorRequest } from "@/lib/use-sponsor-request"
import { cn } from "@/lib/utils"
import { passwordSchema } from "@/lib/validation"
import styles from "./partner.module.css"

// Support sponsoring is no package in the CRM, so it is sent as part of the message
const SUPPORT_OPTION = "support"

const copy = {
  de: {
    orDirectly: "Oder direkt an",
    company: "Firma",
    contactName: "Kontaktperson",
    email: "E-Mail",
    phone: "Telefon (freiwillig)",
    interest: "Interessiert an",
    undecided: "Noch offen",
    support: "Support-Sponsoring",
    message: "Nachricht (freiwillig)",
    submit: "Anfrage senden",
    submitting: "Wird gesendet …",
    sentHeading: "Danke, Ihre Anfrage ist angekommen!",
    sentText:
      "Wir empfehlen Ihnen, jetzt Ihr Partnerprofil zu erstellen. Dort sehen Sie jederzeit den Status Ihrer Anfrage und können Logo, Firmenangaben und Rechnungsadresse ergänzen.",
    createProfile: "Profil erstellen",
    later:
      "Lieber später? Wählen Sie dann beim Login «Passwort vergessen» und geben Sie diese E-Mail-Adresse ein:",
    passwordHeading: "Partnerprofil erstellen",
    passwordText: (email: string) =>
      `Legen Sie ein Passwort fest. Sie melden sich damit und mit ${email} an.`,
    password: "Passwort",
    passwordHint: "Mindestens 12 Zeichen mit Grossbuchstabe, Zahl und Sonderzeichen.",
    savePassword: "Passwort festlegen",
    showPassword: "Anzeigen",
    hidePassword: "Verbergen",
    codeHeading: "E-Mail bestätigen",
    codeText: (email: string) =>
      `Wir haben einen Code an ${email} geschickt. Geben Sie ihn ein, um Ihr Partnerprofil zu öffnen.`,
    code: "Code aus der E-Mail",
    verify: "Profil öffnen",
    resend: "Neuen Code senden",
    existsHeading: "Danke, Ihre Anfrage ist angekommen!",
    existsText:
      "Für diese E-Mail-Adresse gibt es bereits ein Konto, deshalb haben wir kein neues erstellt. Wir melden uns per E-Mail bei Ihnen.",
    signIn: "Anmelden",
    signedInHeading: "Sie haben bereits ein Partnerprofil",
    signedInText: "Dort sehen Sie den Status Ihrer Anfrage und können Ihre Angaben anpassen.",
    openProfile: "Zum Profil",
    failures: {
      failed:
        "Die Anfrage konnte nicht gesendet werden. Bitte versuchen Sie es nochmals oder schreiben Sie an",
      tooMany: "Zu viele Versuche. Bitte warten Sie etwas oder schreiben Sie an",
      profileFailed:
        "Das Profil konnte nicht erstellt werden. Ihre Anfrage ist trotzdem bei uns. Bitte versuchen Sie es nochmals oder schreiben Sie an",
      emailFailed:
        "Der Code konnte nicht verschickt werden. Fordern Sie einen neuen an oder schreiben Sie an",
      codeInvalid: "Der Code ist falsch oder abgelaufen. Bei Problemen schreiben Sie an"
    },
    errors: {
      company: "Bitte geben Sie Ihre Firma an.",
      contactName: "Bitte geben Sie eine Kontaktperson an.",
      email: "Bitte geben Sie eine gültige E-Mail-Adresse an, zum Beispiel name@firma.ch."
    },
    passwordError: "Das Passwort braucht 12 Zeichen, einen Grossbuchstaben, eine Zahl und ein Sonderzeichen."
  },
  en: {
    orDirectly: "Or directly to",
    company: "Company",
    contactName: "Contact person",
    email: "Email",
    phone: "Phone (optional)",
    interest: "Interested in",
    undecided: "Not decided yet",
    support: "Support sponsoring",
    message: "Message (optional)",
    submit: "Send request",
    submitting: "Sending …",
    sentHeading: "Thank you, we received your request!",
    sentText:
      "We recommend creating your partner profile now. It always shows the status of your request and lets you add your logo, company details and billing address.",
    createProfile: "Create profile",
    later: "Prefer to do it later? Choose “Forgot password” on the login page and enter this email address:",
    passwordHeading: "Create partner profile",
    passwordText: (email: string) => `Choose a password. You will sign in with it and ${email}.`,
    password: "Password",
    passwordHint: "At least 12 characters with an uppercase letter, a number and a special character.",
    savePassword: "Set password",
    showPassword: "Show",
    hidePassword: "Hide",
    codeHeading: "Confirm your email",
    codeText: (email: string) => `We sent a code to ${email}. Enter it to open your partner profile.`,
    code: "Code from the email",
    verify: "Open profile",
    resend: "Send a new code",
    existsHeading: "Thank you, we received your request!",
    existsText:
      "There is already an account for this email address, so we did not create a new one. We will contact you by email.",
    signIn: "Sign in",
    signedInHeading: "You already have a partner profile",
    signedInText: "It shows the status of your request and lets you update your details.",
    openProfile: "Open profile",
    failures: {
      failed: "The request could not be sent. Please try again or write to",
      tooMany: "Too many attempts. Please wait a moment or write to",
      profileFailed:
        "The profile could not be created. We still have your request. Please try again or write to",
      emailFailed: "The code could not be sent. Request a new one or write to",
      codeInvalid: "The code is wrong or has expired. If you need help, write to"
    },
    errors: {
      company: "Please enter your company.",
      contactName: "Please enter a contact person.",
      email: "Please enter a valid email address, for example name@company.ch."
    },
    passwordError: "The password needs 12 characters, an uppercase letter, a number and a special character."
  }
} as const

// Moves the focus (and screen readers) to the step that replaces the previous one
const focusOnMount = (element: HTMLElement | null) => element?.focus({ preventScroll: true })

const REQUIRED_FIELDS = ["company", "contactName", "email"] as const
type RequiredField = (typeof REQUIRED_FIELDS)[number]

export function PartnerContact({
  content,
  packages,
  company,
  onCompanyChange,
  interest,
  onInterestChange
}: {
  content: PartnerContent["closing"]
  packages: PartnerPackage[]
  company: string
  onCompanyChange: (company: string) => void
  interest: string
  onInterestChange: (interest: string) => void
}) {
  const { language } = useLanguage()
  const text = copy[language]
  const formRef = useRef<HTMLFormElement>(null)
  const { user } = useAuth()
  const request = useSponsorRequest()
  const [fields, setFields] = useState({ contactName: "", email: "", phone: "", message: "" })
  const passwordRef = useRef<HTMLInputElement>(null)
  const [password, setPassword] = useState("")
  const [passwordInvalid, setPasswordInvalid] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [code, setCode] = useState("")
  const [invalid, setInvalid] = useState<RequiredField[]>([])

  const isValid = (name: RequiredField) => {
    const input = formRef.current?.elements.namedItem(name) as HTMLInputElement
    return input.value.trim() !== "" && input.checkValidity()
  }

  // Errors appear on submit and disappear as soon as the field is corrected
  const recheck = (name: RequiredField) =>
    setInvalid((current) =>
      current.includes(name) && isValid(name) ? current.filter((n) => n !== name) : current
    )

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (request.busy) return
    const failed = REQUIRED_FIELDS.filter((name) => !isValid(name))
    setInvalid(failed)
    if (failed.length > 0) {
      ;(formRef.current?.elements.namedItem(failed[0]) as HTMLInputElement).focus()
      return
    }

    const isSupport = interest === SUPPORT_OPTION
    const message = [isSupport ? `${text.interest}: ${text.support}` : "", fields.message.trim()]
      .filter(Boolean)
      .join("\n\n")
    await request.submit({
      companyName: company,
      contactName: fields.contactName,
      email: fields.email.trim(),
      phone: fields.phone,
      message,
      interestedIn: isSupport ? null : interest || null
    })
  }

  const handlePassword = (event: FormEvent) => {
    event.preventDefault()
    const isInvalid = !passwordSchema.safeParse(password).success
    setPasswordInvalid(isInvalid)
    if (isInvalid) passwordRef.current?.focus()
    else void request.createProfile(password)
  }

  const requiredProps = (name: RequiredField) => ({
    id: `contact-${name}`,
    name,
    required: true,
    "aria-invalid": invalid.includes(name),
    "aria-describedby": invalid.includes(name) ? `contact-${name}-error` : undefined
  })
  const errorFor = (name: RequiredField) =>
    invalid.includes(name) && (
      <span className={styles.error} id={`contact-${name}-error`}>
        {text.errors[name]}
      </span>
    )

  const failure = (
    <p className={cn(styles.status, styles.full)} role="status" data-error="">
      {request.error && (
        <>
          {text.failures[request.error]}{" "}
          <a href={`mailto:${Emails.infoZentralHack}`}>{Emails.infoZentralHack}</a>.
        </>
      )}
    </p>
  )

  // Steps that replace the form once the request is sent
  const message = (heading: string, description: string, children: ReactNode) => (
    <div key={request.step} className={styles.done} ref={focusOnMount} tabIndex={-1}>
      <h3>{heading}</h3>
      <p>{description}</p>
      {children}
    </div>
  )

  return (
    <section className={cn(styles.band, styles.contact)} id="contact" aria-labelledby="contact-heading">
      <div>
        <h2 id="contact-heading">{localize(content.contactHeading, language)}</h2>
        <p>
          {localize(content.contactDescription, language)} {text.orDirectly}{" "}
          <a href={`mailto:${Emails.infoZentralHack}`}>{Emails.infoZentralHack}</a>.
        </p>
      </div>
      {request.step === "sent" ? (
        message(
          text.sentHeading,
          text.sentText,
          <>
            <button type="button" className={styles.button} onClick={request.choosePassword}>
              {text.createProfile}
            </button>
            <p className={styles.later}>
              {text.later} <strong>{request.email}</strong>
            </p>
          </>
        )
      ) : request.step === "password" ? (
        message(
          text.passwordHeading,
          text.passwordText(request.email),
          <form className={styles.form} onSubmit={handlePassword} noValidate>
            {/* Lets password managers save the password together with the email */}
            <input type="email" autoComplete="username" value={request.email} readOnly hidden />
            <div className={cn(styles.field, styles.full)}>
              <label htmlFor="contact-password">{text.password}</label>
              <div className={styles.password}>
                <input
                  ref={passwordRef}
                  id="contact-password"
                  required
                  aria-invalid={passwordInvalid}
                  aria-describedby={cn("contact-password-hint", passwordInvalid && "contact-password-error")}
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  maxLength={72}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    if (passwordSchema.safeParse(event.target.value).success) setPasswordInvalid(false)
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-controls="contact-password">
                  {showPassword ? text.hidePassword : text.showPassword}
                </button>
              </div>
              {passwordInvalid && (
                <span className={styles.error} id="contact-password-error">
                  {text.passwordError}
                </span>
              )}
              <span className={styles.hint} id="contact-password-hint">
                {text.passwordHint}
              </span>
            </div>
            <div className={styles.full}>
              <button type="submit" className={styles.button} disabled={request.busy}>
                {text.savePassword}
              </button>
            </div>
            {failure}
          </form>
        )
      ) : request.step === "code" ? (
        message(
          text.codeHeading,
          text.codeText(request.email),
          <form
            className={styles.form}
            onSubmit={(event) => {
              event.preventDefault()
              void request.verify(code)
            }}>
            <div className={cn(styles.field, styles.full)}>
              <label htmlFor="contact-code">{text.code}</label>
              <input
                id="contact-code"
                className={styles.code}
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                autoComplete="one-time-code"
                maxLength={6}
                required
              />
            </div>
            <div className={cn(styles.actions, styles.full)}>
              <button
                type="submit"
                className={styles.button}
                disabled={request.busy || code.trim().length !== 6}>
                {text.verify}
              </button>
              <button
                type="button"
                className={cn(styles.button, styles.outline)}
                disabled={request.busy}
                onClick={() => {
                  setCode("")
                  void request.resend()
                }}>
                {text.resend}
              </button>
            </div>
            {failure}
          </form>
        )
      ) : request.step === "exists" ? (
        message(
          text.existsHeading,
          text.existsText,
          <Link href="/auth/login" className={styles.button}>
            {text.signIn}
          </Link>
        )
      ) : user?.role === "sponsor" ? (
        <div className={styles.done}>
          <h3>{text.signedInHeading}</h3>
          <p>{text.signedInText}</p>
          <Link href="/dashboard" className={styles.button}>
            {text.openProfile}
          </Link>
        </div>
      ) : (
        <form ref={formRef} className={styles.form} onSubmit={handleSubmit} noValidate>
          <div className={styles.field}>
            <label htmlFor="contact-company">{text.company}</label>
            <input
              {...requiredProps("company")}
              autoComplete="organization"
              maxLength={200}
              value={company}
              onChange={(event) => {
                onCompanyChange(event.target.value)
                recheck("company")
              }}
            />
            {errorFor("company")}
          </div>
          <div className={styles.field}>
            <label htmlFor="contact-contactName">{text.contactName}</label>
            <input
              {...requiredProps("contactName")}
              autoComplete="name"
              maxLength={200}
              value={fields.contactName}
              onChange={(event) => {
                setFields({ ...fields, contactName: event.target.value })
                recheck("contactName")
              }}
            />
            {errorFor("contactName")}
          </div>
          <div className={styles.field}>
            <label htmlFor="contact-email">{text.email}</label>
            <input
              {...requiredProps("email")}
              type="email"
              autoComplete="email"
              maxLength={200}
              value={fields.email}
              onChange={(event) => {
                setFields({ ...fields, email: event.target.value })
                recheck("email")
              }}
            />
            {errorFor("email")}
          </div>
          <div className={styles.field}>
            <label htmlFor="contact-phone">{text.phone}</label>
            <input
              id="contact-phone"
              type="tel"
              autoComplete="tel"
              maxLength={20}
              value={fields.phone}
              onChange={(event) => setFields({ ...fields, phone: event.target.value })}
            />
          </div>
          <div className={cn(styles.field, styles.full)}>
            <label htmlFor="contact-interest">{text.interest}</label>
            <select
              id="contact-interest"
              value={interest}
              onChange={(event) => onInterestChange(event.target.value)}>
              <option value="">{text.undecided}</option>
              {[...packages].reverse().map((pkg) => (
                <option key={pkg.id} value={pkg.id}>
                  {getSponsorPackageByLanguage(pkg, language).name}
                </option>
              ))}
              <option value={SUPPORT_OPTION}>{text.support}</option>
            </select>
          </div>
          <div className={cn(styles.field, styles.full)}>
            <label htmlFor="contact-message">{text.message}</label>
            <textarea
              id="contact-message"
              rows={4}
              maxLength={5000}
              value={fields.message}
              onChange={(event) => setFields({ ...fields, message: event.target.value })}
            />
          </div>
          <div className={styles.full}>
            <button type="submit" className={styles.button} disabled={request.busy}>
              {request.busy ? text.submitting : text.submit}
            </button>
          </div>
          {failure}
        </form>
      )}
    </section>
  )
}
