import type { NextAuthConfig } from "next-auth"
import Credentials from "next-auth/providers/credentials"
import Okta from "next-auth/providers/okta"
import { getDemoUser } from "@/lib/data/demo-users"

export const authConfig: NextAuthConfig = {
  providers: [
    // Okta SSO — used when OKTA_ISSUER is configured
    ...(process.env.OKTA_ISSUER && process.env.OKTA_CLIENT_ID && process.env.OKTA_CLIENT_SECRET
      ? [
          Okta({
            clientId: process.env.OKTA_CLIENT_ID,
            clientSecret: process.env.OKTA_CLIENT_SECRET,
            issuer: process.env.OKTA_ISSUER,
          }),
        ]
      : []),
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null
        const user = getDemoUser(String(credentials.email))
        if (!user || user.password !== String(credentials.password)) return null
        return {
          id: user.email,
          email: user.email,
          name: user.name,
        }
      },
    }),
  ],
  pages: {
    signIn: "/auth/login",
    error: "/auth/error",
  },
  callbacks: {
    async jwt({ token, user, account, profile }) {
      if (user) {
        token.email = user.email
        token.name = user.name
      }
      // Okta returns profile on first sign-in via OIDC
      if (account?.provider === "okta" && profile) {
        token.email = profile.email as string
        token.name = (profile.name ?? profile.given_name ?? "") as string
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.email = token.email as string
        session.user.name = token.name as string
      }
      return session
    },
  },
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, // 8 hours
  },
}

