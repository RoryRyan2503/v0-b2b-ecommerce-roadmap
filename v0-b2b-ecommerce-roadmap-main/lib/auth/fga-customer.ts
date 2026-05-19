/**
 * lib/auth/fga-customer.ts
 *
 * Builds a Customer object from Okta FGA relationship data.
 *
 * This replaces `getCustomerByEmail()` from demo-users.ts as the
 * authoritative source for "what can this user see".
 *
 * Profile data (name, company, addresses) still comes from demo-users.ts
 * because FGA only stores *relationships*, not profile attributes.
 * In production you'd fetch profile data from your CRM / identity system.
 *
 * Flow:
 *   1. session.user.email  →  FGA ListObjects (buyer of salesorg)
 *   2. FGA result          →  list of SalesOrgCodes
 *   3. Build Customer object using those SalesOrgCodes + profile from demoUsers
 */

import { getUserSalesOrgs } from "@/lib/auth/fga"
import { getDemoUser } from "@/lib/data/demo-users"
import type { Customer, SalesOrgCode } from "@/lib/types"
import { salesOrgs as salesOrgDefs } from "@/lib/data/sales-orgs"

/**
 * Returns a Customer object whose salesOrgs are driven by FGA,
 * not the hardcoded demoUsers array.
 *
 * Falls back to demoUsers if FGA returns no salesOrgs (e.g. store not yet
 * seeded), so the demo still works during development.
 */
export async function getCustomerFromFga(email: string): Promise<Customer | null> {
  const profile = getDemoUser(email)
  if (!profile) return null  // unknown user — no profile data

  let fgaSalesOrgs: SalesOrgCode[] = []

  try {
    fgaSalesOrgs = await getUserSalesOrgs(email)
  } catch (err) {
    // FGA not configured or store not seeded yet — fall back to demo data
    console.warn("[FGA] Could not query FGA, falling back to demo-users:", (err as Error).message)
    return profile.customer
  }

  if (fgaSalesOrgs.length === 0) {
    // FGA is reachable but no tuples seeded yet — fall back
    console.warn("[FGA] No salesOrgs returned for", email, "— falling back to demo-users")
    return profile.customer
  }

  // Build a Customer using FGA-derived salesOrgs.
  // We reuse the existing soldTo shell from the profile but override salesOrgs.
  const base = profile.customer
  const firstSoldTo = base.soldTos[0]

  // Filter to only salesOrgs that FGA says this user can access.
  // defaultSalesOrg must be one the user is entitled to.
  const entitledDefault = fgaSalesOrgs.includes(firstSoldTo.defaultSalesOrg)
    ? firstSoldTo.defaultSalesOrg
    : fgaSalesOrgs[0]

  const customer: Customer = {
    ...base,
    soldTos: [
      {
        ...firstSoldTo,
        salesOrgs: fgaSalesOrgs,
        defaultSalesOrg: entitledDefault,
      },
    ],
  }

  return customer
}

/**
 * Thin wrapper: returns Customer from FGA if FGA_STORE_ID is configured,
 * otherwise falls back to demo-users.
 *
 * Drop this into app/layout.tsx instead of getCustomerByEmail().
 */
export async function resolveCustomer(email: string): Promise<Customer | null> {
  if (!process.env.FGA_STORE_ID || process.env.FGA_STORE_ID === "your_fga_store_id") {
    // FGA not yet configured — use demo data directly
    const { getCustomerByEmail } = await import("@/lib/data/demo-users")
    return getCustomerByEmail(email)
  }
  return getCustomerFromFga(email)
}
