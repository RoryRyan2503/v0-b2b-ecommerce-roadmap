import type { NextAuthConfig } from "next-auth"
import Okta from "next-auth/providers/okta"

// Debug: Log provider configuration at startup
console.log("[v0] Auth Providers:", {
  okta: process.env.OKTA_CLIENT_ID ? "configured" : "not configured",
  ping: process.env.PING_CLIENT_ID ? "configured" : "not configured",
})

export const authConfig: NextAuthConfig = {
  debug: process.env.NODE_ENV === "development",
  providers: [
    ...(process.env.OKTA_CLIENT_ID ? [
      Okta({
        clientId: process.env.OKTA_CLIENT_ID,
        clientSecret: process.env.OKTA_CLIENT_SECRET ?? "",
        issuer: process.env.OKTA_ISSUER ?? "",
      }),
    ] : []),
    ...(process.env.PING_CLIENT_ID ? [
      {
        id: "ping",
        name: "Ping Identity",
        type: "oauth" as const,
        clientId: process.env.PING_CLIENT_ID!,
        clientSecret: process.env.PING_CLIENT_SECRET!,
        issuer: process.env.PING_ISSUER!,
        // Explicit endpoints — no OIDC discovery, no network call at startup
        authorization: {
          url: `${process.env.PING_ISSUER}/authorize`,
          params: { scope: "openid profile email", response_type: "code", prompt: "login" },
        },
        token:    `${process.env.PING_ISSUER}/token`,
        userinfo: `${process.env.PING_ISSUER}/userinfo`,
        checks: ["pkce", "state"] as ("pkce" | "state" | "none")[],
        profile(profile: Record<string, unknown>) {
          const given  = (profile.given_name  as string) ?? ""
          const family = (profile.family_name as string) ?? ""
          const name   = (profile.name as string) ?? [given, family].filter(Boolean).join(" ") ?? ""
          const email  = (profile.email as string) ?? ""
          return {
            id:    profile.sub as string,
            name:  name  || email.split("@")[0] || "Ping User",
            email: email || `${String(profile.sub)}@pingone`,
            image: null,
          }
        },
      },
    ] : []),
  ],
  pages: {
    signIn: "/auth/login",
    error: "/auth/error",
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user
      const isOnAdmin = nextUrl.pathname.startsWith("/admin")
      const isOnAuth = nextUrl.pathname.startsWith("/auth")
      const publicPaths = ["/", "/architecture", "/roadmap", "/comparison"]
      const isPublic = publicPaths.includes(nextUrl.pathname)

      // Allow public paths without auth
      if (isPublic || isOnAuth) {
        return true
      }

      // Admin routes require authentication
      if (isOnAdmin) {
        if (isLoggedIn) return true
        return false // Redirect to login
      }

      // For demo purposes, allow all other routes
      // In production, you'd check tool access here
      return true
    },
    async jwt({ token, user, account, profile }) {
      if (account && user) {
        token.accessToken = account.access_token
        token.idToken = account.id_token
        token.provider = account.provider  // "okta" | "ping"
        token.sub = profile?.sub ?? undefined
        token.email = user.email
        token.name = user.name

        // ── Ping Identity: forward custom p1- attributes into the JWT ────────
        if (account.provider === "ping" && profile) {
          const p = profile as Record<string, unknown>
          token.pingRoles      = (p["p1-roles"]        as string[]) ?? []
          token.pingSalesOrgs  = (p["p1-salesOrgs"]    as string[]) ?? []
          token.pingSoldTos    = (p["p1-soldTos"]      as string[]) ?? []
          token.pingPersona    = (p["p1-persona"]       as string)  ?? ""
          token.pingSpendLimit = (p["p1-spendLimit"]   as number)   ?? 0
          token.pingCustomerId = (p["p1-customerId"]   as string)   ?? ""
          token.pingDepartment = (p["p1-department"]   as string)   ?? ""
          token.pingOrg        = (p["p1-organization"] as string)   ?? ""
        }

        // ── Okta: forward group-based roles ──────────────────────────────────
        if (account.provider === "okta" && profile) {
          const p = profile as Record<string, unknown>
          token.oktaId = p.sub
          token.oktaGroups = (p.groups as string[]) ?? []
        }
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub as string
        // @ts-expect-error - extending session type
        session.user.provider    = token.provider
        // @ts-expect-error
        session.user.roles       = token.pingRoles ?? token.oktaGroups ?? []
        // @ts-expect-error
        session.user.salesOrgs   = token.pingSalesOrgs ?? []
        // @ts-expect-error
        session.user.soldTos     = token.pingSoldTos ?? []
        // @ts-expect-error
        session.user.persona     = token.pingPersona ?? ""
        // @ts-expect-error
        session.user.customerId  = token.pingCustomerId ?? ""
        // @ts-expect-error
        session.accessToken      = token.accessToken
      }
      return session
    },
  },
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // 8 hours
  },
}
