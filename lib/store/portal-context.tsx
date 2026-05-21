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
  /** Viewer role: can browse products but cannot add to cart or view orders */
  isViewer: boolean
  canAddToCart: boolean
  canViewOrders: boolean
  /** Admin role: can see all products, all orders, all quotes regardless of sold-to */
  isAdmin: boolean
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
    // NextAuth session (Auth0 / Ping / Okta)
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
          persona:    (u.persona    as string)   ?? "",
          customerId: (u.customerId as string)   ?? "",
          company:    (u.company    as string)   ?? "",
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

  // ── Effective customer: filter soldTos + override company from session ───
  // When Auth0/Okta/Ping provides soldTo IDs, narrow the customer's soldTos to
  // only those the user is entitled to (prevents showing other customers' data).
  const effectiveCustomer = useMemo<Customer>(() => {
    const sessionSoldToIds = (authUser?.attributes?.soldTos as string[]) ?? []
    const sessionCompany   = (authUser?.attributes?.company  as string)   ?? ""

    // Filter soldTos to those the session grants (when session provides them)
    let soldTos = resolvedCustomer.soldTos
    if (sessionSoldToIds.length > 0) {
      const filtered = resolvedCustomer.soldTos.filter((st) => sessionSoldToIds.includes(st.id))
      // Also search ALL other customer records for sold-tos we don't have locally
      if (filtered.length > 0) {
        soldTos = filtered
      }
      // If no match (unknown sold-to IDs), keep all resolved soldTos as fallback
    }

    const company = sessionCompany || resolvedCustomer.company
    if (soldTos === resolvedCustomer.soldTos && company === resolvedCustomer.company) {
      return resolvedCustomer
    }
    return { ...resolvedCustomer, soldTos, company }
  }, [resolvedCustomer, authUser?.attributes?.soldTos, authUser?.attributes?.company])

  // ── Active sold-to — reset to first sold-to when customer changes ────────
  const [activeSoldToId, setActiveSoldToId] = useState<string>(
    defaultCustomer.soldTos[2]?.id ?? defaultCustomer.soldTos[0].id,
  )

  // When the customer changes (different demo user logged in), reset sold-to
  useEffect(() => {
    const first = effectiveCustomer.soldTos[0]?.id
    if (first) setActiveSoldToId(first)
  }, [effectiveCustomer.id, effectiveCustomer.soldTos, authUser?.email])

  const [isAuthenticated, setAuthenticated] = useState<boolean>(false)

  // Sync isAuthenticated with actual session state
  useEffect(() => {
    const hasSession = !!(session?.user || demoUser)
    setAuthenticated(hasSession)
  }, [session, demoUser])

  const value = useMemo<PortalContextValue>(() => {
    const activeSoldTo =
      effectiveCustomer.soldTos.find((s) => s.id === activeSoldToId) ??
      effectiveCustomer.soldTos[0]
    const defaultSalesOrg = activeSoldTo.defaultSalesOrg
    const currency = salesOrgs[defaultSalesOrg]?.currency ?? "USD"

    // Permission flags derived from persona or roles
    const persona = (
      (authUser?.attributes?.persona as string) ??
      effectiveCustomer.persona ??
      ""
    ).toLowerCase()
    const roles = (authUser?.roles ?? []).map((r) => r.toLowerCase())
    const isViewer = persona === "viewer" || roles.includes("viewer")
    const isAdmin  = persona === "admin"  || roles.includes("admin")

    // Admin sees ALL products across every sales org
    const allSalesOrgCodes = Object.keys(salesOrgs) as SalesOrgCode[]
    const availableSalesOrgs = isAdmin
      ? allSalesOrgCodes
      : activeSoldTo.salesOrgs as SalesOrgCode[]

    return {
      customer: effectiveCustomer,
      authUser,
      activeSoldTo,
      setActiveSoldToId,
      availableSalesOrgs,
      defaultSalesOrg,
      currency,
      isAuthenticated,
      setAuthenticated,
      isViewer,
      isAdmin,
      canAddToCart: !isViewer,
      canViewOrders: !isViewer,
    }
  }, [effectiveCustomer, activeSoldToId, isAuthenticated, authUser])

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>
}

export function usePortal() {
  const ctx = useContext(PortalContext)
  if (!ctx) throw new Error("usePortal must be used inside PortalProvider")
  return ctx
}
