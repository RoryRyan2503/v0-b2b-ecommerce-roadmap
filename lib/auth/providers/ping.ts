/**
 * ─────────────────────────────────────────────────────────────────────────────
 * PING IDENTITY AUTH PROVIDER
 * ─────────────────────────────────────────────────────────────────────────────
 * Live implementation for PingOne trial environment.
 *
 * STATUS: ✅ ACTIVE — credentials configured, users seeded via seed-ping-users.ts
 *
 * HOW TO ACTIVATE:
 *   1. Create an OIDC Web App in PingOne Admin Console
 *   2. Set redirect URI: <APP_URL>/api/auth/callback/ping
 *   3. Add these env vars to .env.local:
 *        PING_CLIENT_ID=<your-app-client-id>
 *        PING_CLIENT_SECRET=<your-app-client-secret>
 *        PING_ISSUER=https://<env-id>.auth.pingone.com/<env-id>/as
 *        PING_REDIRECT_URI=http://localhost:3000/api/auth/callback/ping
 *   4. Add Ping as a NextAuth provider in lib/auth/auth.config.ts (see TODO below)
 *   5. Set NEXT_PUBLIC_PING_ENABLED=true in .env.local
 *
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * TODO (NextAuth integration): In lib/auth/auth.config.ts, add:
 *
 *   import PingIdentity from "next-auth/providers/ping-identity"
 *   // or use custom OIDC:
 *   import type { OIDCConfig } from "@auth/core/providers"
 *
 *   providers: [
 *     ...existingProviders,
 *     {
 *       id: "ping",
 *       name: "Ping Identity",
 *       type: "oidc",
 *       issuer: process.env.PING_ISSUER,
 *       clientId: process.env.PING_CLIENT_ID,
 *       clientSecret: process.env.PING_CLIENT_SECRET,
 *       authorization: { params: { scope: "openid profile email address" } },
 *       profile(profile) {
 *         return normalizePingProfile(profile)  // function below
 *       }
 *     } satisfies OIDCConfig<PingProfile>,
 *   ]
 *
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { AuthProviderDefinition, AuthResult, UnifiedAuthUser } from "./types"

/** Shape of a PingOne OIDC token claims (standard + custom p1_ attributes) */
export interface PingProfile {
  sub: string
  email?: string
  email_verified?: boolean
  name?: string
  given_name?: string
  family_name?: string
  /**
   * Custom PingOne schema attributes.
   * These are configured in PingOne Admin → Schema → Custom Attributes,
   * then mapped to OIDC claims in the application's Attribute Mappings section.
   * PingOne names: p1-roles, p1-salesOrgs, p1-soldTos etc. (hyphens only, no underscores)
   */
  "p1-roles"?: string[]        // ["buyer","approver"]
  "p1-salesOrgs"?: string[]    // ["IA01","BA01","PT02"]
  "p1-soldTos"?: string[]      // ["ST-1001","ST-1002"]
  "p1-persona"?: string        // "buyer" | "admin" | "approver" ...
  "p1-spendLimit"?: number     // 25000
  "p1-department"?: string     // "Procurement"
  "p1-organization"?: string   // "ACME Industries"
  "p1-customerId"?: string     // "CUST-1" — links to Customer record in code
  /** Legacy group memberships (not used if p1- attrs are set) */
  memberOf?: string[]
  [key: string]: unknown
}

/**
 * Normalizes a PingOne OIDC profile into the common UnifiedAuthUser.
 * Prefers explicit p1_ custom attributes over group-derived roles.
 */
export function normalizePingProfile(profile: PingProfile): UnifiedAuthUser {
  // Prefer explicit p1-roles; fall back to group-name mapping
  const roles =
    profile["p1-roles"] && profile["p1-roles"]!.length > 0
      ? profile["p1-roles"]!
      : mapPingGroupsToRoles(profile.memberOf ?? [])

  return {
    provider: "ping",
    userId: profile.sub,
    name: profile.name ?? `${profile.given_name ?? ""} ${profile.family_name ?? ""}`.trim(),
    email: profile.email ?? "",
    roles,
    attributes: {
      salesOrgs:    profile["p1-salesOrgs"]   ?? [],
      soldTos:      profile["p1-soldTos"]     ?? [],
      persona:      profile["p1-persona"]     ?? "viewer",
      spendLimit:   profile["p1-spendLimit"]  ?? 0,
      department:   profile["p1-department"]  ?? "",
      organization: profile["p1-organization"] ?? "",
      customerId:   profile["p1-customerId"]  ?? "",
    },
    relationships: {
      soldTos: profile["p1-soldTos"] ?? [],
    },
    rawProfile: profile as Record<string, unknown>,
  }
}

/**
 * Maps PingOne group memberships to internal role strings.
 * Only used as fallback when p1_roles custom attribute is not set.
 * Group names must match exactly what's in PingOne Admin → Identities → Groups.
 */
function mapPingGroupsToRoles(groups: string[]): string[] {
  const roleMap: Record<string, string> = {
    // PingOne group name → internal role
    "Commerce-Admins":       "admin",
    "Commerce-Buyers":       "buyer",
    "Commerce-Approvers":    "approver",
    "Commerce-Procurement":  "procurement_user",
    "Commerce-Viewers":      "viewer",
    "Commerce-SuperUsers":   "super_user",
    "Commerce-Partners":     "external_partner",
    "Commerce-Sales":        "sales_user",
  }
  const mapped = groups.map((g) => roleMap[g]).filter(Boolean) as string[]
  return mapped.length > 0 ? mapped : ["viewer"]
}

/**
 * Check if Ping Identity is configured via env vars.
 */
function isPingConfigured(): boolean {
  if (typeof window !== "undefined") {
    // Client-side: rely on public env flag
    return process.env.NEXT_PUBLIC_PING_ENABLED === "true"
  }
  // Server-side
  return !!(process.env.PING_CLIENT_ID && process.env.PING_CLIENT_SECRET && process.env.PING_ISSUER)
}

/**
 * The Ping Identity provider definition.
 * Shows as a card in the login page — login button disabled until configured.
 */
export const pingProvider: AuthProviderDefinition = {
  id: "ping",
  name: "Ping Identity",
  description: "Enterprise SSO via PingOne. Authenticated users carry roles, salesOrgs and soldTos as OIDC claims.",
  enabled: isPingConfigured(),
  isEnterprise: true,

  async login(options?: Record<string, unknown>): Promise<AuthResult> {
    if (!isPingConfigured()) {
      return {
        success: false,
        error: "Ping Identity is not configured. Add PING_CLIENT_ID, PING_CLIENT_SECRET, and PING_ISSUER to your .env.local file.",
      }
    }
    try {
      const { signIn } = await import("next-auth/react")
      await signIn("ping", { callbackUrl: (options?.callbackUrl as string) ?? "/" })
      return { success: true }
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : "Ping Identity login failed",
      }
    }
  },

  async logout(redirectTo?: string): Promise<void> {
    const { signOut } = await import("next-auth/react")
    await signOut({ callbackUrl: redirectTo ?? "/auth/login" })
  },

  async getUser(): Promise<UnifiedAuthUser | null> {
    try {
      const { getSession } = await import("next-auth/react")
      const session = await getSession()
      if (!session?.user) return null
      const u = session.user as Record<string, unknown>
      return {
        provider: "ping",
        userId: (u.id as string) ?? "",
        name: (u.name as string) ?? "",
        email: (u.email as string) ?? "",
        roles: (u.roles as string[]) ?? [],
        attributes: {
          salesOrgs:   (u.salesOrgs as string[]) ?? [],
          soldTos:     (u.soldTos   as string[]) ?? [],
          persona:     (u.persona   as string)   ?? "viewer",
          customerId:  (u.customerId as string)  ?? "",
        },
        relationships: {
          soldTos: (u.soldTos as string[]) ?? [],
        },
        rawProfile: u,
      }
    } catch {
      return null
    }
  },
}
