"use client"

import { createContext, useContext, useMemo, useState, useEffect, type ReactNode } from "react"
import { customer as fallbackCustomer } from "@/lib/data/customer"
import type { Customer, SalesOrgCode, SoldTo } from "@/lib/types"
import { salesOrgs } from "@/lib/data/sales-orgs"

type PortalContextValue = {
  customer: Customer
  activeSoldTo: SoldTo
  setActiveSoldToId: (id: string) => void
  /** Sales orgs available to the current sold-to */
  availableSalesOrgs: SalesOrgCode[]
  /** Default sales org used to seed product list price */
  defaultSalesOrg: SalesOrgCode
  /** Currency tied to the default sales org */
  currency: "USD" | "EUR" | "GBP" | "SGD" | "INR"
  isAuthenticated: boolean
  setAuthenticated: (b: boolean) => void
}

const PortalContext = createContext<PortalContextValue | null>(null)

export function PortalProvider({
  children,
  initialCustomer,
}: {
  children: ReactNode
  initialCustomer?: Customer | null
}) {
  // Derive customer directly from prop so it always reflects the current session.
  // Do NOT put this in useState — useState only reads the initial value once at
  // mount, so the logged-in user's data would never replace the fallback.
  const customer = initialCustomer ?? fallbackCustomer

  const [activeSoldToId, setActiveSoldToId] = useState<string>(customer.soldTos[0].id)
  const [isAuthenticated, setAuthenticated] = useState<boolean>(!!initialCustomer)

  // When the user logs in / out the server component passes a new initialCustomer.
  // Reset the active sold-to to the new user's first account.
  useEffect(() => {
    const c = initialCustomer ?? fallbackCustomer
    setActiveSoldToId(c.soldTos[0].id)
    setAuthenticated(!!initialCustomer)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCustomer?.id])

  const value = useMemo<PortalContextValue>(() => {
    const activeSoldTo = customer.soldTos.find((s) => s.id === activeSoldToId) ?? customer.soldTos[0]
    const defaultSalesOrg = activeSoldTo.defaultSalesOrg
    const currency = salesOrgs[defaultSalesOrg].currency
    return {
      customer,
      activeSoldTo,
      setActiveSoldToId,
      availableSalesOrgs: activeSoldTo.salesOrgs,
      defaultSalesOrg,
      currency,
      isAuthenticated,
      setAuthenticated,
    }
  }, [activeSoldToId, isAuthenticated, initialCustomer])

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>
}

export function usePortal() {
  const ctx = useContext(PortalContext)
  if (!ctx) throw new Error("usePortal must be used inside PortalProvider")
  return ctx
}
