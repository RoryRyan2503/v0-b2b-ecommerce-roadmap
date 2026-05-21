/**
 * ─────────────────────────────────────────────────────────────────────────────
 * DEMO CUSTOMER CATALOGUE
 * ─────────────────────────────────────────────────────────────────────────────
 * One Customer record per demo user.
 * Keyed by the demo userId from lib/auth/providers/demo.ts
 *
 * Each Customer contains:
 *   - Real soldTos with salesOrgs[] — drives product entitlement on /products
 *   - ShipTo addresses — drives checkout / cart
 *   - defaultSalesOrg per soldTo — drives price currency on the catalog
 *
 * PortalProvider reads the demo session cookie → looks up userId here →
 * sets the right customer into context → all pages react automatically.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { Customer } from "@/lib/types"

// ── 1. Priya Shah — ACME Industries (default) ─────────────────────────────
// Multi-BU buyer: IA + BA + PT across US, EMEA, APAC
// Available salesOrgs: IA01, IA02, BA01, BA02, PT01, PT02
export const priyaShahCustomer: Customer = {
  id: "CUST-001",
  name: "Priya Shah",
  email: "priya.shah@acme-industries.com",
  company: "ACME Industries Holdings",
  persona: "Buyer",
  soldTos: [
    {
      id: "ST-1001",
      name: "ACME Refining - Houston Plant",
      salesOrgs: ["IA01", "PT01"],
      defaultSalesOrg: "IA01",
      paymentTerms: "Net 45",
      shipTos: [
        { id: "SH-1001-A", name: "ACME Refining - Receiving Dock A", line1: "1200 Bayport Blvd", city: "Pasadena", state: "TX", country: "USA", postal: "77507" },
        { id: "SH-1001-B", name: "ACME Refining - Control Room Annex", line1: "1200 Bayport Blvd, Bldg 4", city: "Pasadena", state: "TX", country: "USA", postal: "77507" },
        { id: "SH-1001-C", name: "ACME Refining - Tank Farm Gate", line1: "1500 Bayport Blvd, Gate 7", city: "Pasadena", state: "TX", country: "USA", postal: "77507" },
      ],
    },
    {
      id: "ST-1002",
      name: "ACME Properties - Midtown Tower",
      salesOrgs: ["BA01"],
      defaultSalesOrg: "BA01",
      paymentTerms: "Net 30",
      shipTos: [
        { id: "SH-1002-A", name: "ACME Midtown Tower - Loading Bay", line1: "501 Madison Ave", city: "New York", state: "NY", country: "USA", postal: "10022" },
      ],
    },
    {
      id: "ST-1003",
      name: "ACME Industries - Enterprise Account",
      salesOrgs: ["IA01", "BA01", "PT01"],
      defaultSalesOrg: "IA01",
      paymentTerms: "Net 60",
      shipTos: [
        { id: "SH-1003-A", name: "ACME HQ - Central Receiving", line1: "200 Industrial Way", city: "Charlotte", state: "NC", country: "USA", postal: "28202" },
        { id: "SH-1003-B", name: "ACME West Campus", line1: "880 Tech Park Dr", city: "San Jose", state: "CA", country: "USA", postal: "95110" },
        { id: "SH-1003-C", name: "ACME Distribution - Memphis", line1: "4220 Logistics Pkwy", city: "Memphis", state: "TN", country: "USA", postal: "38118" },
      ],
    },
    {
      id: "ST-1004",
      name: "ACME Chemicals - Rotterdam Plant",
      salesOrgs: ["IA02", "PT01"],
      defaultSalesOrg: "IA02",
      paymentTerms: "Net 45",
      shipTos: [
        { id: "SH-1004-A", name: "ACME Rotterdam - Plant Gate 2", line1: "Welplaatweg 90", city: "Rotterdam", state: "ZH", country: "Netherlands", postal: "3197 KS" },
        { id: "SH-1004-B", name: "ACME Rotterdam - Warehouse C", line1: "Welplaatweg 90, Whse C", city: "Rotterdam", state: "ZH", country: "Netherlands", postal: "3197 KS" },
      ],
    },
    {
      id: "ST-1005",
      name: "ACME Properties - London Estates",
      salesOrgs: ["BA02"],
      defaultSalesOrg: "BA02",
      paymentTerms: "Net 30",
      shipTos: [
        { id: "SH-1005-A", name: "ACME Canary Wharf Tower", line1: "25 North Colonnade", city: "London", state: "ENG", country: "United Kingdom", postal: "E14 5HF" },
      ],
    },
    {
      id: "ST-1006",
      name: "ACME Petrochemicals - Singapore",
      salesOrgs: ["IA02", "PT02", "BA02"],
      defaultSalesOrg: "PT02",
      paymentTerms: "Net 60",
      shipTos: [
        { id: "SH-1006-A", name: "ACME Jurong Island - Site 12", line1: "12 Banyan Drive", city: "Singapore", state: "SG", country: "Singapore", postal: "627864" },
        { id: "SH-1006-B", name: "ACME APAC HQ - Marina One", line1: "5 Straits View, Tower 1", city: "Singapore", state: "SG", country: "Singapore", postal: "018935" },
      ],
    },
  ],
}

// ── 2. Miguel Patel — BlueRock Holdings ───────────────────────────────────
// Partner/Admin: Fire & Building Automation, BA01 only
// Limited catalog: Building Automation products only
export const miguelPatelCustomer: Customer = {
  id: "CUST-002",
  name: "Miguel Patel",
  email: "miguel.patel1@example.com",
  company: "BlueRock Holdings",
  persona: "Admin",
  soldTos: [
    {
      id: "ST-2001",
      name: "BlueRock Holdings - Head Office",
      salesOrgs: ["BA01"],
      defaultSalesOrg: "BA01",
      paymentTerms: "Net 30",
      shipTos: [
        { id: "SH-2001-A", name: "BlueRock HQ - Receiving", line1: "225 Innovation Dr", city: "Everett", state: "WA", country: "USA", postal: "98201" },
      ],
    },
    {
      id: "ST-2002",
      name: "BlueRock Holdings - UK Branch",
      salesOrgs: ["BA02"],
      defaultSalesOrg: "BA02",
      paymentTerms: "Net 30",
      shipTos: [
        { id: "SH-2002-A", name: "BlueRock UK - Site Office", line1: "14 Techpark Ave", city: "Manchester", state: "ENG", country: "United Kingdom", postal: "M1 2WD" },
      ],
    },
  ],
}

// ── 3. Alex Admin — Honeywell Internal ────────────────────────────────────
// Super-admin: sees all BUs, all salesOrgs, all sold-tos
export const alexAdminCustomer: Customer = {
  id: "CUST-003",
  name: "Alex Admin",
  email: "alex.admin@honeywell-demo.com",
  company: "Honeywell",
  persona: "Admin",
  soldTos: [
    {
      id: "ST-3001",
      name: "Honeywell - Internal NA Operations",
      salesOrgs: ["IA01", "BA01", "PT01"],
      defaultSalesOrg: "IA01",
      paymentTerms: "Net 30",
      shipTos: [
        { id: "SH-3001-A", name: "Honeywell HQ - Charlotte NC", line1: "855 S Mint St", city: "Charlotte", state: "NC", country: "USA", postal: "28202" },
      ],
    },
    {
      id: "ST-3002",
      name: "Honeywell - Internal EMEA Operations",
      salesOrgs: ["IA02", "BA02", "PT01"],
      defaultSalesOrg: "IA02",
      paymentTerms: "Net 30",
      shipTos: [
        { id: "SH-3002-A", name: "Honeywell EMEA - Amsterdam", line1: "Scorpius 77", city: "Hoofddorp", state: "NH", country: "Netherlands", postal: "2132 LR" },
      ],
    },
    {
      id: "ST-3003",
      name: "Honeywell - Internal APAC Operations",
      salesOrgs: ["IA02", "PT02", "BA02"],
      defaultSalesOrg: "PT02",
      paymentTerms: "Net 30",
      shipTos: [
        { id: "SH-3003-A", name: "Honeywell APAC - Singapore", line1: "17 Changi Business Park", city: "Singapore", state: "SG", country: "Singapore", postal: "486800" },
      ],
    },
  ],
}

// ── 4. Sam Sales — Honeywell IA Sales Rep ─────────────────────────────────
// IA North America only, limited to IA01 sold-tos
export const samSalesCustomer: Customer = {
  id: "CUST-004",
  name: "Sam Sales",
  email: "sam.sales@honeywell-demo.com",
  company: "Honeywell",
  persona: "Buyer",
  soldTos: [
    {
      id: "ST-1001",
      name: "ACME Refining - Houston Plant",
      salesOrgs: ["IA01"],
      defaultSalesOrg: "IA01",
      paymentTerms: "Net 45",
      shipTos: [
        { id: "SH-1001-A", name: "ACME Refining - Receiving Dock A", line1: "1200 Bayport Blvd", city: "Pasadena", state: "TX", country: "USA", postal: "77507" },
      ],
    },
    {
      id: "ST-1003",
      name: "ACME Industries - Enterprise Account",
      salesOrgs: ["IA01"],
      defaultSalesOrg: "IA01",
      paymentTerms: "Net 60",
      shipTos: [
        { id: "SH-1003-A", name: "ACME HQ - Central Receiving", line1: "200 Industrial Way", city: "Charlotte", state: "NC", country: "USA", postal: "28202" },
      ],
    },
  ],
}

// ── 5. Victor Viewer — APAC Operations Observer ───────────────────────────
// Read-only, PT02 Singapore only
export const victorViewerCustomer: Customer = {
  id: "CUST-005",
  name: "Victor Viewer",
  email: "victor.viewer@honeywell-demo.com",
  company: "Honeywell",
  persona: "Viewer",
  soldTos: [
    {
      id: "ST-1006",
      name: "ACME Petrochemicals - Singapore",
      salesOrgs: ["PT02"],
      defaultSalesOrg: "PT02",
      paymentTerms: "Net 60",
      shipTos: [
        { id: "SH-1006-A", name: "ACME Jurong Island - Site 12", line1: "12 Banyan Drive", city: "Singapore", state: "SG", country: "Singapore", postal: "627864" },
      ],
    },
  ],
}

// ── 6. Patricia Partner — ExternalCorp Ltd ────────────────────────────────
// External partner, BA01 only, limited spend
export const patriciaPartnerCustomer: Customer = {
  id: "CUST-006",
  name: "Patricia Partner",
  email: "patricia.partner@external-corp.com",
  company: "ExternalCorp Ltd",
  persona: "Buyer",
  soldTos: [
    {
      id: "ST-6001",
      name: "ExternalCorp - US Operations",
      salesOrgs: ["BA01"],
      defaultSalesOrg: "BA01",
      paymentTerms: "Net 30",
      shipTos: [
        { id: "SH-6001-A", name: "ExternalCorp US - Warehouse", line1: "8800 Commerce Blvd", city: "Atlanta", state: "GA", country: "USA", postal: "30318" },
      ],
    },
  ],
}

// ── Customer lookup map: demoUserId → Customer ────────────────────────────
export const customersByDemoUserId: Record<string, Customer> = {
  "demo-priya-shah":    priyaShahCustomer,
  "demo-miguel-patel":  miguelPatelCustomer,
  "demo-admin":         alexAdminCustomer,
  "demo-sales":         samSalesCustomer,
  "demo-viewer":        victorViewerCustomer,
  "demo-partner":       patriciaPartnerCustomer,
}

// ── Lookup by Ping customerId (p1-customerId attribute) ───────────────────
export const customersByCustomerId: Record<string, Customer> = {
  // Short format (Ping)
  "CUST-1": priyaShahCustomer,
  "CUST-2": miguelPatelCustomer,
  "CUST-3": alexAdminCustomer,
  "CUST-4": samSalesCustomer,
  "CUST-5": victorViewerCustomer,
  "CUST-6": patriciaPartnerCustomer,
  // Padded format (Auth0 user_metadata)
  "CUST-001": priyaShahCustomer,
  "CUST-002": miguelPatelCustomer,
  "CUST-003": alexAdminCustomer,
  "CUST-004": samSalesCustomer,
  "CUST-005": victorViewerCustomer,
  "CUST-006": patriciaPartnerCustomer,
}

// ── Lookup by Ping/Okta/Auth0 email ──────────────────────────────────────
export const customersByEmail: Record<string, Customer> = {
  // Demo / Ping emails
  "priya.shah@acme-demo.com":           priyaShahCustomer,
  "miguel.patel@bluerock-demo.com":     miguelPatelCustomer,
  "alex.admin@honeywell-demo.com":      alexAdminCustomer,
  "sam.sales@ia-demo.com":              samSalesCustomer,
  "victor.viewer@pt-demo.com":          victorViewerCustomer,
  "patricia.partner@partner-demo.com":  patriciaPartnerCustomer,
  // Auth0 emails (matched against customer.email field)
  "priya.shah@acme-industries.com":     priyaShahCustomer,
  "priya.shah@acme.com":                priyaShahCustomer,
  "sravya.shah@google.com":             priyaShahCustomer,
  "miguel.patel1@example.com":          miguelPatelCustomer,
  "sam.sales@honeywell-demo.com":       samSalesCustomer,
  "victor.viewer@honeywell-demo.com":   victorViewerCustomer,
  "patricia.partner@external-corp.com": patriciaPartnerCustomer,
  // Okta emails — add the exact emails you used when creating Okta users
  "priya.shah@acme-okta.com":           priyaShahCustomer,
  "miguel.patel@bluerock-okta.com":     miguelPatelCustomer,
  "alex.admin@honeywell-okta.com":      alexAdminCustomer,
  "victor.viewer@honeywell-okta.com":   victorViewerCustomer,
  "sam.sales@honeywell-okta.com":       samSalesCustomer,
  "patricia.partner@external-okta.com": patriciaPartnerCustomer,
}

/** Default customer (Priya Shah) used when no session exists */
export const customer = priyaShahCustomer

/**
 * Resolve customer from any available identifier:
 *   1. demo userId  (demo-*)
 *   2. Ping customerId  (CUST-*)
 *   3. email  (works for both demo + Ping users without attribute mappings)
 * Falls back to Priya Shah default.
 */
export function getCustomerForDemoUser(
  userId: string | null | undefined,
  customerId?: string | null,
  email?: string | null,
): Customer {
  if (userId && customersByDemoUserId[userId])   return customersByDemoUserId[userId]
  if (customerId && customersByCustomerId[customerId]) return customersByCustomerId[customerId]
  if (email) {
    const lowerEmail = email.toLowerCase()
    const match = customersByEmail[lowerEmail]
    if (match) return match
  }
  return priyaShahCustomer
}
