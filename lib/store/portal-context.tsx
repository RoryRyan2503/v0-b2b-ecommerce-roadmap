"use client"

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { useSession } from "next-auth/react"
import { getCustomerForDemoUser, customer as defaultCustomer } from "@/lib/data/customers"
import type { Customer, SalesOrgCode, SoldTo } from "@/lib/types"
import { salesOrgs } from "@/lib/data/sales-orgs"
import { getDemoUser } from "@/lib/auth/providers/demo-session"
import type { UnifiedAuthUser } from "@/lib/auth/providers/types"

type PortalContextValue = {
  customer: Customer
  /** The active UnifiedAuthUser (demo / ping / okta session, or null) */
  authUser: UnifiedAuthUser | null
  activeSoldTo: SoldTo
  setActiveSoldToId: (id: string) => void
  availableSalesOrgs: SalesOrgCode[]
  defaultSalesOrg: SalesOrgCode
  currency: "USD" | "EUR" | "GBP" | "SGD"
  isAuthenticated: boolean
  setAuthenticated: (b: boolean) => void
}

const PortalContext = createContext<PortalContextValue | null>(null)

export function PortalProvider({ children }: { children: ReactNode }) {
  // ── NextAuth session (Okta / Ping) ───────────────────────────────────────
  const { data: session } = useSession()

  // ── Demo session (localStorage polling) ─────────────────────────────────
  const [demoUser, setDemoUser] = useState<UnifiedAuthUser | null>(null)

  useEffect(() => {
    setDemoUser(getDemoUser())
    const interval = setInterval(() => {
      const current = getDemoUser()
      setDemoUser((prev) => (prev?.userId !== current?.userId ? current : prev))
    }, 500)
    return () => clearInterval(interval)
  }, [])

  // ── Resolve authUser: Ping > Okta > Demo ─────────────────────────────────
  const authUser = useMemo<UnifiedAuthUser | null>(() => {
    // NextAuth session (Ping or Okta)
    if (session?.user) {
      const u = session.user as Record<string, unknown>
      const provider = (u.provider as string) ?? "okta"
      const rawName  = (u.name  as string) ?? ""
      const rawEmail = (u.email as string) ?? ""
      const userId   = (u.id    as string) ?? ""
      return {
        provider,
        userId,
        name:  rawName  || rawEmail.split("@")[0] || `${provider} user`,
        email: rawEmail || `${userId}@pingone`,
        roles: (u.roles as string[]) ?? [],
        attributes: {
          salesOrgs:  (u.salesOrgs  as string[]) ?? [],
          soldTos:    (u.soldTos    as string[]) ?? [],
          persona:    (u.persona    as string)   ?? "viewer",
          customerId: (u.customerId as string)   ?? "",
        },
        relationships: {
          soldTos: (u.soldTos as string[]) ?? [],
        },
        rawProfile: u,
      }
    }
    // Demo session fallback
    return demoUser
  }, [session, demoUser])

  // ── Resolve Customer from auth user ─────────────────────────────────────
  const resolvedCustomer = useMemo(
    () => getCustomerForDemoUser(
      authUser?.userId,
      authUser?.attributes?.customerId as string | null | undefined,
      authUser?.email,
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [authUser?.userId, authUser?.attributes?.customerId, authUser?.email],
  )

  // ── Active sold-to — reset to first sold-to when customer changes ────────
  const [activeSoldToId, setActiveSoldToId] = useState<string>(
    defaultCustomer.soldTos[2]?.id ?? defaultCustomer.soldTos[0].id,
  )

  // When the customer changes (different demo user logged in), reset sold-to
  useEffect(() => {
    const first = resolvedCustomer.soldTos[0]?.id
    if (first) setActiveSoldToId(first)
  }, [resolvedCustomer.id, authUser?.email])

  const [isAuthenticated, setAuthenticated] = useState<boolean>(false)

  // Sync isAuthenticated with actual session state
  useEffect(() => {
    const hasSession = !!(session?.user || demoUser)
    setAuthenticated(hasSession)
  }, [session, demoUser])

  const value = useMemo<PortalContextValue>(() => {
    const activeSoldTo =
      resolvedCustomer.soldTos.find((s) => s.id === activeSoldToId) ??
      resolvedCustomer.soldTos[0]
    const defaultSalesOrg = activeSoldTo.defaultSalesOrg
    const currency = salesOrgs[defaultSalesOrg]?.currency ?? "USD"

    return {
      customer: resolvedCustomer,
      authUser,
      activeSoldTo,
      setActiveSoldToId,
      availableSalesOrgs: activeSoldTo.salesOrgs,
      defaultSalesOrg,
      currency,
      isAuthenticated,
      setAuthenticated,
    }
  }, [resolvedCustomer, activeSoldToId, isAuthenticated, authUser])

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>
}

export function usePortal() {
  const ctx = useContext(PortalContext)
  if (!ctx) throw new Error("usePortal must be used inside PortalProvider")
  return ctx
}
