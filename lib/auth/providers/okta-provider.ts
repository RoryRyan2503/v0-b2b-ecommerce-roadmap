/**
 * ─────────────────────────────────────────────────────────────────────────────
 * OKTA AUTH PROVIDER
 * ─────────────────────────────────────────────────────────────────────────────
 * Wraps the existing NextAuth v5 Okta configuration already in this project.
 * Normalizes the returned profile into the shared UnifiedAuthUser format.
 *
 * Existing NextAuth wiring:
 *   - Config:    lib/auth/auth.config.ts  (Okta provider with env vars)
 *   - Handler:   lib/auth/auth.ts         (signIn / signOut / auth exports)
 *   - Route:     app/api/auth/[...nextauth]/route.ts
 *   - Env vars:  OKTA_CLIENT_ID, OKTA_CLIENT_SECRET, OKTA_ISSUER, AUTH_SECRET
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { AuthProviderDefinition, AuthResult, UnifiedAuthUser } from "./types"

/**
 * Normalizes an Okta/NextAuth session user into the common UnifiedAuthUser.
 * Call this in the NextAuth `session` callback if you want unified shape.
 */
export function normalizeOktaUser(rawProfile: {
  sub?: string
  email?: string
  name?: string
  given_name?: string
  family_name?: string
  groups?: string[]
  hon_id?: string
  department?: string
  [key: string]: unknown
}): UnifiedAuthUser {
  // Map Okta groups to roles (customize this mapping for your tenant)
  const roles = mapOktaGroupsToRoles(rawProfile.groups ?? [])

  return {
    provider: "okta",
    userId: rawProfile.sub ?? rawProfile.email ?? "unknown",
    name: rawProfile.name ?? `${rawProfile.given_name ?? ""} ${rawProfile.family_name ?? ""}`.trim(),
    email: rawProfile.email ?? "",
    roles,
    attributes: {
      department: rawProfile.department ?? "",
      honId: rawProfile.hon_id ?? "",
      // Add more Okta profile claims here as needed
    },
    relationships: {},
    rawProfile: rawProfile as Record<string, unknown>,
  }
}

/**
 * Maps Okta group memberships to internal role strings.
 * Customize this for your Okta tenant's group naming conventions.
 */
function mapOktaGroupsToRoles(groups: string[]): string[] {
  const roleMap: Record<string, string> = {
    "HON-Commerce-Admins": "admin",
    "HON-Commerce-Buyers": "buyer",
    "HON-Commerce-Approvers": "approver",
    "HON-Commerce-Procurement": "procurement_user",
    "HON-Commerce-Viewers": "viewer",
    "HON-Commerce-SuperUsers": "super_user",
    // TODO: Add your actual Okta group names here
  }

  const mapped = groups
    .map((g) => roleMap[g])
    .filter(Boolean) as string[]

  // If no recognized groups, assign basic viewer role
  return mapped.length > 0 ? mapped : ["viewer"]
}

/**
 * The Okta provider definition.
 * Delegates login to NextAuth's signIn("okta") redirect flow.
 */
export const oktaProvider: AuthProviderDefinition = {
  id: "okta",
  name: "Okta SSO",
  description: "Enterprise SSO via Okta Identity Engine. Requires OKTA_CLIENT_ID, OKTA_CLIENT_SECRET, OKTA_ISSUER.",
  enabled:
    !!(
      process.env.NEXT_PUBLIC_OKTA_ENABLED === "true" ||
      // Will be missing on client — treated as enabled if env suggests config exists
      typeof process.env.OKTA_CLIENT_ID !== "undefined"
    ),
  isEnterprise: true,

  /**
   * Triggers NextAuth's Okta redirect flow.
   * We dynamically import next-auth/react to keep this provider client-safe.
   */
  async login(options?: Record<string, unknown>): Promise<AuthResult> {
    try {
      const { signIn } = await import("next-auth/react")
      await signIn("okta", {
        callbackUrl: (options?.callbackUrl as string) ?? "/",
      })
      // signIn redirects — if we get here something went wrong
      return { success: false, error: "Redirect did not occur" }
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Okta login failed",
      }
    }
  },

  async logout(redirectTo?: string): Promise<void> {
    const { signOut } = await import("next-auth/react")
    await signOut({ callbackUrl: redirectTo ?? "/auth/login" })
  },

  async getUser(): Promise<UnifiedAuthUser | null> {
    // On client, use useSession() hook. This is for server-side fallback.
    return null
  },
}
