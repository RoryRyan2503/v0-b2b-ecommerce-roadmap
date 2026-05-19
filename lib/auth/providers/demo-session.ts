/**
 * ─────────────────────────────────────────────────────────────────────────────
 * DEMO SESSION STORE
 * ─────────────────────────────────────────────────────────────────────────────
 * Handles reading / writing the demo auth session.
 * Works both on client (localStorage) and via cookie for middleware checks.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { UnifiedAuthUser } from "./types"
import { DEMO_SESSION_KEY, DEMO_SESSION_COOKIE } from "./types"

export interface DemoSession {
  user: UnifiedAuthUser
  createdAt: number
  expiresAt: number
}

const SESSION_DURATION_MS = 8 * 60 * 60 * 1000 // 8 hours

/** Set demo session in localStorage + cookie (client-side) */
export function setDemoSession(user: UnifiedAuthUser): void {
  if (typeof window === "undefined") return

  const session: DemoSession = {
    user,
    createdAt: Date.now(),
    expiresAt: Date.now() + SESSION_DURATION_MS,
  }

  // Store full session in localStorage
  localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session))

  // Set a cookie readable by middleware (non-httpOnly for demo purposes)
  const expires = new Date(session.expiresAt).toUTCString()
  document.cookie = `${DEMO_SESSION_COOKIE}=${encodeURIComponent(
    JSON.stringify({ userId: user.userId, provider: user.provider, roles: user.roles })
  )}; expires=${expires}; path=/; SameSite=Lax`
}

/** Clear demo session from localStorage + cookie */
export function clearDemoSession(): void {
  if (typeof window === "undefined") return
  localStorage.removeItem(DEMO_SESSION_KEY)
  document.cookie = `${DEMO_SESSION_COOKIE}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`
}

/** Get demo session from localStorage (client-side) */
export function getDemoSession(): DemoSession | null {
  if (typeof window === "undefined") return null

  try {
    const raw = localStorage.getItem(DEMO_SESSION_KEY)
    if (!raw) return null

    const session: DemoSession = JSON.parse(raw)

    // Check expiry
    if (session.expiresAt < Date.now()) {
      clearDemoSession()
      return null
    }

    return session
  } catch {
    return null
  }
}

/** Get demo user from localStorage */
export function getDemoUser(): UnifiedAuthUser | null {
  return getDemoSession()?.user ?? null
}

/** Check if demo session is active */
export function hasDemoSession(): boolean {
  return getDemoSession() !== null
}
