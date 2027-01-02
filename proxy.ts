import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"
import { verifyJWT } from "@/lib/auth"
import {
  EVENT_PHASE_HEADER,
  POST_EVENT_LOCKED_ERROR,
  canSignIn,
  isPlatformLocked,
  type EventPhase
} from "@/lib/event-phase"
import { getEventPhaseConfig } from "@/lib/event-phase-server"

// Still reachable for everyone while the platform is locked, so the remaining roles can sign in and everyone can sign out
const POST_EVENT_ALLOWED_API = ["/api/auth/login", "/api/auth/2fa/verify", "/api/auth/logout"]
// The partner phase exists to collect partner requests, and sponsors use their profile meanwhile
const PARTNER_PHASE_ALLOWED_API = [
  "/api/sponsor-contact",
  "/api/sponsor/account",
  "/api/auth/password-reset/request",
  "/api/auth/password-reset/confirm"
]
const PARTNER_PHASE_ALLOWED_PAGES = ["/dashboard", "/auth/reset-password"]
// GET endpoints that still write (e.g. confirmation links), locked like any other write
const POST_EVENT_CLOSED_GET_API = ["/api/newsletter/confirm"]
// Pages that only make sense while the event is running
const POST_EVENT_CLOSED_PAGES = ["/dashboard", "/profile", "/auth/reset-password", "/newsletter"]
const SAFE_METHODS = ["GET", "HEAD", "OPTIONS"]

function isLockedApiRequest(request: NextRequest, pathname: string, phase: EventPhase) {
  if (!pathname.startsWith("/api/")) return false
  if (POST_EVENT_CLOSED_GET_API.includes(pathname)) return true
  if (phase === "partner" && PARTNER_PHASE_ALLOWED_API.includes(pathname)) return false
  return !SAFE_METHODS.includes(request.method) && !POST_EVENT_ALLOWED_API.includes(pathname)
}

function withSecurityHeaders(response: NextResponse) {
  response.headers.set("X-Content-Type-Options", "nosniff")
  response.headers.set("X-Frame-Options", "DENY")
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin")
  return response
}

export async function proxy(request: NextRequest) {
  let token = request.cookies.get("token")?.value
  const bearer = request.headers.get("authorization")?.startsWith("Bearer ")
    ? request.headers.get("authorization")!.slice(7)
    : null
  const pathname = request.nextUrl.pathname
  const { phase } = await getEventPhaseConfig()

  let dropSession = false
  let dropBearer = false
  if (isPlatformLocked(phase)) {
    // lib/middleware.ts prefers the Bearer header over the cookie, so check whichever it would use
    const sessionToken = bearer ?? token
    const keepsSession = !!sessionToken && canSignIn(verifyJWT(sessionToken)?.role, phase)

    if (!keepsSession) {
      // Roles that may not sign in lose their session and are treated as signed out
      if (token) {
        request.cookies.delete("token")
        token = undefined
        dropSession = true
      }
      dropBearer = !!bearer

      if (isLockedApiRequest(request, pathname, phase)) {
        const locked = NextResponse.json({ success: false, error: POST_EVENT_LOCKED_ERROR }, { status: 403 })
        if (dropSession) locked.cookies.delete("token")
        return withSecurityHeaders(locked)
      }

      const isClosedPage =
        POST_EVENT_CLOSED_PAGES.some((route) => pathname.startsWith(route)) &&
        !(phase === "partner" && PARTNER_PHASE_ALLOWED_PAGES.some((route) => pathname.startsWith(route)))
      if (isClosedPage) {
        const redirect = NextResponse.redirect(new URL("/", request.url))
        if (dropSession) redirect.cookies.delete("token")
        return withSecurityHeaders(redirect)
      }
    }
  }

  const protectedRoutes = ["/dashboard", "/admin", "/profile"]
  const isProtectedRoute = protectedRoutes.some((route) => pathname.startsWith(route))

  if (isProtectedRoute && !token) {
    const loginUrl = new URL("/auth/login", request.url)
    // Only allow relative paths to prevent open redirect
    if (pathname.startsWith("/") && !pathname.startsWith("//")) {
      loginUrl.searchParams.set("from", pathname)
    }
    const redirect = NextResponse.redirect(loginUrl)
    if (dropSession) redirect.cookies.delete("token")
    return withSecurityHeaders(redirect)
  }

  // Always overwrite the phase header so clients cannot spoof it
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set(EVENT_PHASE_HEADER, phase)
  if (dropSession) requestHeaders.set("cookie", request.cookies.toString())
  if (dropBearer) requestHeaders.delete("authorization")

  const response = NextResponse.next({ request: { headers: requestHeaders } })
  if (dropSession) response.cookies.delete("token")
  return withSecurityHeaders(response)
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"]
}
