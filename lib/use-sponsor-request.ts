"use client"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import type { SponsorAccountResult, SponsorRequestInput, SponsorRequestResult } from "@/lib/sponsor-request"

// form: fill in the request. sent: request arrived, a profile is recommended. password and code: set up the profile.
// exists: request arrived, but the email already has an account.
type Step = "form" | "sent" | "password" | "code" | "exists"
type RequestError = "failed" | "tooMany" | "profileFailed" | "emailFailed" | "codeInvalid"

const post = (url: string, body: unknown) =>
  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  })

// Flow of both request forms (partner search and live homepage): send the request, then optionally set up the profile
export function useSponsorRequest() {
  const router = useRouter()
  const { verify2FA } = useAuth()
  const [step, setStep] = useState<Step>("form")
  const [email, setEmail] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<RequestError | null>(null)
  // Kept to request a new code
  const password = useRef("")

  const run = async (action: () => Promise<void>, fallback: RequestError) => {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (cause) {
      console.error("[Sponsor Request]", cause)
      setError(fallback)
    } finally {
      setBusy(false)
    }
  }

  const submit = (request: SponsorRequestInput) =>
    run(async () => {
      const response = await post("/api/sponsor-contact", request)
      if (response.status === 429) return setError("tooMany")
      if (!response.ok) throw new Error(`Status ${response.status}`)

      const result = (await response.json()).data as SponsorRequestResult
      setEmail(request.email)
      setStep(result.account === "created" ? "sent" : "exists")
    }, "failed")

  const createProfile = (newPassword: string) =>
    run(async () => {
      const response = await post("/api/sponsor/account", { email, password: newPassword })
      if (response.status === 429) return setError("tooMany")
      if (response.status === 409) return setStep("exists")
      if (!response.ok) throw new Error(`Status ${response.status}`)

      const result = (await response.json()).data as SponsorAccountResult
      password.current = newPassword
      setStep("code")
      if (!result.emailSent) setError("emailFailed")
    }, "profileFailed")

  return {
    step,
    busy,
    error,
    email,
    submit,
    choosePassword: () => setStep("password"),
    createProfile,
    resend: () => createProfile(password.current),
    verify: (code: string) =>
      run(async () => {
        await verify2FA(email, code.trim())
        router.push("/dashboard")
      }, "codeInvalid"),
    reset: () => {
      password.current = ""
      setEmail("")
      setStep("form")
      setError(null)
    }
  }
}
