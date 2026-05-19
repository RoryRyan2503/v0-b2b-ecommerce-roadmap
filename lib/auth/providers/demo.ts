/**
 * ─────────────────────────────────────────────────────────────────────────────
 * DEMO AUTH PROVIDER
 * ─────────────────────────────────────────────────────────────────────────────
 * Bypasses real authentication entirely.
 * Used for demoing RBAC, ABAC, ReBAC, Zanzibar-style FGAC locally.
 *
 * Each mock user carries:
 *   - roles[]         → RBAC: coarse-grained role checks (admin, buyer, viewer…)
 *   - attributes{}    → ABAC: fine-grained policy attributes:
 *                          • identity:  honId, contactId, userType, persona
 *                          • org:       accountId, accountNumber, erpNumber, company
 *                          • geo:       region, country, state
 *                          • commerce:  salesOrgs[], activeSalesArea, lineOfBusiness[]
 *                          • security:  clearance, employeeType, isSuperUser
 *                          • tool:      approved tool IDs for tool-level access gates
 *   - relationships{} → ReBAC / Zanzibar: graph edges
 *                          • soldTos[], memberOf[], manages[], approves[], partnerOf[]
 *
 * FUTURE ACCESS CONTROL SCENARIOS these attributes enable:
 *   ✦ Page-level access    → roles[] + attributes.clearance
 *   ✦ Sales-org scoping    → attributes.salesOrgs[] + attributes.activeSalesArea
 *   ✦ Product visibility   → attributes.lineOfBusiness[] + attributes.salesOrgs[]
 *   ✦ Data-level filtering → relationships.soldTos[] (only see your own orders)
 *   ✦ Tool entitlement     → attributes.toolAccess[] (only approved tools visible)
 *   ✦ Spend limit gates    → attributes.spendLimit (approve only within limit)
 *   ✦ Org hierarchy        → relationships.manages[] + relationships.approves[]
 *   ✦ Partner isolation    → attributes.userType === "Partner" + relationships.partnerOf[]
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { AuthProviderDefinition, AuthResult, UnifiedAuthUser } from "./types"
import { setDemoSession, clearDemoSession, getDemoUser } from "./demo-session"

// ─── Mock User Catalogue ───────────────────────────────────────────────────

export const DEMO_USERS: UnifiedAuthUser[] = [

  // ── 1. Priya Shah ─────────────────────────────────────────────────────────
  // Source: lib/data/customer.ts (current default portal customer)
  // Access profile: Multi-BU buyer across IA, BA, PT in US, EMEA, APAC
  // ABAC scenarios: salesOrg-scoped product catalog, sold-to data isolation
  // ReBAC scenarios: access only orders/quotes for her 6 sold-to accounts
  {
    provider: "demo",
    userId: "demo-priya-shah",
    name: "Priya Shah",
    email: "priya.shah@acme-industries.com",
    roles: ["buyer", "approver"],
    attributes: {
      // ── Identity ──
      honId: "h200001",
      contactId: "CUST-001",
      userType: "Customer",
      employeeType: "internal",
      persona: "Buyer",
      isSuperUser: false,
      portalStatus: "Active",
      // ── Organisation ──
      company: "ACME Industries Holdings",
      accountId: "ACME-001",
      // ── Geography ──
      region: "US",
      country: "US",
      language: "en",
      // ── Commerce ──
      // All sales orgs Priya has access to across her 6 sold-tos
      salesOrgs: ["IA01", "IA02", "BA01", "BA02", "PT01", "PT02"],
      defaultSalesOrg: "IA01",
      activeSalesArea: "IA01_10",
      lineOfBusiness: ["Industrial Automation", "Building Automation", "Process Technology"],
      paymentTerms: "Net 45",
      // ── Security / Authorization ──
      clearance: "high",
      // ── Tool Access ──
      toolAccess: ["TOOL-ORDERS", "TOOL-CART", "TOOL-QUOTES", "TOOL-CATALOG"],
    },
    relationships: {
      // ReBAC: she can only see data belonging to these sold-tos
      soldTos: ["ST-1001", "ST-1002", "ST-1003", "ST-1004", "ST-1005", "ST-1006"],
      // Org membership
      memberOf: ["org:acme-industries", "org:acme-refining", "org:acme-properties"],
      // She approves orders raised by junior buyers in her org
      approves: ["demo-sales"],
    },
  },

  // ── 2. Miguel Patel ───────────────────────────────────────────────────────
  // Source: BlueRock Holdings partner data (shared JSON)
  // Access profile: Partner Admin — Fire LOB, 3 sales areas, 4 approved tools
  // ABAC scenarios: LOB-restricted catalog (Fire only), partner data isolation
  // ReBAC scenarios: tool entitlement gates, single-account sold-to scope
  {
    provider: "demo",
    userId: "demo-miguel-patel",
    name: "Miguel Patel",
    email: "miguel.patel1@example.com",
    roles: ["admin", "buyer"],
    attributes: {
      // ── Identity ──
      honId: "h125001",
      contactId: "003CT0001",
      userType: "Partner",
      employeeType: "external",
      persona: "GBE",
      isSuperUser: false,
      portalStatus: "Active",
      relationship: "Direct",
      // ── Organisation ──
      company: "BlueRock Holdings",
      accountId: "001ACC001",
      accountNumber: "4098086",
      erpNumber: "S4H100",
      accountType: "Distributor",
      // ── Geography ──
      region: "US",
      country: "US",
      state: "WA",
      city: "Everett",
      language: "es",
      // ── Commerce ──
      // BlueRock's 3 sales areas across 3 sales orgs
      salesOrgs: ["4050", "8421", "1492"],
      activeSalesArea: "8421_20",
      lineOfBusiness: ["Fire"],
      // ── Security / Authorization ──
      clearance: "medium",
      userRole: "Admin",
      // ── Tool Access (approved tools from partner data) ──
      // Future gate: only show nav items / pages for tools in this list
      toolAccess: ["TL001", "TL003", "TL004", "TL009"],
    },
    relationships: {
      // ReBAC: Miguel can only see data for BlueRock's sold-to
      soldTos: ["001ACC001"],
      // Partner relationship to Honeywell org
      partnerOf: ["org:honeywell"],
      memberOf: ["org:bluerock-holdings"],
    },
    // Raw tool access detail — useful for tool-level entitlement demos
    rawProfile: {
      toolAccessDetail: [
        { masterToolId: "TL001", name: "e-Commerce",        status: "Approved", grantedDate: "2026-04-27" },
        { masterToolId: "TL003", name: "Order Status",      status: "Approved", grantedDate: "2026-04-24" },
        { masterToolId: "TL004", name: "Customer Support",  status: "Approved", grantedDate: "2026-01-12" },
        { masterToolId: "TL009", name: "My Invoices",       status: "Approved", grantedDate: "2026-05-09" },
      ],
      salesAreaDetail: [
        { salesOrg: "4050", currency: "GBP", distributionChannel: "10", division: "D", salesArea: "4050_10" },
        { salesOrg: "8421", currency: "CAD", distributionChannel: "20", division: "A", salesArea: "8421_20" },
        { salesOrg: "1492", currency: "INR", distributionChannel: "40", division: "C", salesArea: "1492_40" },
      ],
    },
  },

  // ── 3. Alex Admin ─────────────────────────────────────────────────────────
  // Honeywell internal super-admin — full platform access, all BUs, all orgs
  {
    provider: "demo",
    userId: "demo-admin",
    name: "Alex Admin",
    email: "alex.admin@honeywell-demo.com",
    roles: ["admin", "super_user"],
    attributes: {
      honId: "h000001",
      contactId: "INT-ADMIN-001",
      userType: "Internal",
      employeeType: "internal",
      persona: "Admin",
      isSuperUser: true,
      portalStatus: "Active",
      company: "Honeywell",
      region: "US",
      country: "US",
      department: "IT",
      clearance: "high",
      salesOrgs: ["IA01", "IA02", "BA01", "BA02", "PT01", "PT02"],
      lineOfBusiness: ["Industrial Automation", "Building Automation", "Process Technology"],
      toolAccess: ["TL001", "TL002", "TL003", "TL004", "TL005", "TL006", "TL007", "TL008", "TL009", "TOOL-ADMIN"],
    },
    relationships: {
      manages: ["sales-team", "procurement-team", "org:acme-industries", "org:bluerock-holdings"],
      memberOf: ["org:honeywell", "org:IA-NA", "org:BA-NA", "org:PT-NA"],
    },
  },

  // ── 4. Sam Sales ──────────────────────────────────────────────────────────
  // IA sales rep — can place orders for IA01 only, limited catalog visibility
  {
    provider: "demo",
    userId: "demo-sales",
    name: "Sam Sales",
    email: "sam.sales@honeywell-demo.com",
    roles: ["sales_user", "buyer"],
    attributes: {
      honId: "h300002",
      contactId: "INT-SALES-002",
      userType: "Internal",
      employeeType: "internal",
      persona: "Sales",
      isSuperUser: false,
      portalStatus: "Active",
      company: "Honeywell",
      region: "US",
      country: "US",
      department: "sales",
      clearance: "medium",
      // Sales rep scoped to IA North America only
      salesOrgs: ["IA01"],
      defaultSalesOrg: "IA01",
      lineOfBusiness: ["Industrial Automation"],
      toolAccess: ["TL001", "TL003", "TOOL-CART", "TOOL-ORDERS"],
    },
    relationships: {
      memberOf: ["org:honeywell", "sales-team"],
      reportsWith: ["demo-admin"],
      // Can place orders on behalf of these accounts
      soldTos: ["ST-1001", "ST-1003"],
    },
  },

  // ── 5. Victor Viewer ──────────────────────────────────────────────────────
  // Read-only observer — can view catalog and orders, cannot place or approve
  {
    provider: "demo",
    userId: "demo-viewer",
    name: "Victor Viewer",
    email: "victor.viewer@honeywell-demo.com",
    roles: ["viewer"],
    attributes: {
      honId: "h400003",
      contactId: "INT-VIEW-003",
      userType: "Internal",
      employeeType: "internal",
      persona: "Viewer",
      isSuperUser: false,
      portalStatus: "Active",
      company: "Honeywell",
      region: "APAC",
      country: "SG",
      department: "operations",
      clearance: "low",
      salesOrgs: ["PT02"],
      defaultSalesOrg: "PT02",
      lineOfBusiness: ["Process Technology"],
      toolAccess: ["TL003", "TOOL-CATALOG"],
    },
    relationships: {
      memberOf: ["org:honeywell"],
      soldTos: ["ST-1006"],
    },
  },

  // ── 6. Patricia Partner ───────────────────────────────────────────────────
  // External gold-tier partner — limited catalog, no admin access, own data only
  {
    provider: "demo",
    userId: "demo-partner",
    name: "Patricia Partner",
    email: "patricia.partner@external-corp.com",
    roles: ["external_partner", "buyer"],
    attributes: {
      honId: "h500004",
      contactId: "EXT-PART-004",
      userType: "Partner",
      employeeType: "external",
      persona: "GBE",
      isSuperUser: false,
      portalStatus: "Active",
      relationship: "Indirect",
      company: "ExternalCorp Ltd",
      accountId: "EXT-001",
      accountNumber: "9900001",
      region: "US",
      country: "US",
      department: "procurement",
      clearance: "low",
      partnerTier: "gold",
      contractId: "CTR-2024-007",
      salesOrgs: ["BA01"],
      defaultSalesOrg: "BA01",
      lineOfBusiness: ["Building Automation"],
      toolAccess: ["TL001", "TL003"],
      spendLimit: 25000,
    },
    relationships: {
      partnerOf: ["org:honeywell"],
      memberOf: ["org:external-corp"],
      soldTos: ["EXT-ST-001"],
    },
  },
]

// ─── Demo Provider ─────────────────────────────────────────────────────────

export const demoProvider: AuthProviderDefinition = {
  id: "demo",
  name: "Demo Login",
  description: "Mock users for RBAC / ABAC / ReBAC demos. No real authentication.",
  enabled: true,
  isEnterprise: false,

  async login(options?: Record<string, unknown>): Promise<AuthResult> {
    const userId = options?.userId as string
    const user = DEMO_USERS.find((u) => u.userId === userId) ?? DEMO_USERS[0]

    // Store session client-side
    setDemoSession(user)

    return {
      success: true,
      user,
      redirectTo: (options?.callbackUrl as string) || "/",
    }
  },

  async logout(redirectTo?: string): Promise<void> {
    clearDemoSession()
    if (typeof window !== "undefined") {
      window.location.href = redirectTo ?? "/auth/login"
    }
  },

  async getUser(): Promise<UnifiedAuthUser | null> {
    return getDemoUser()
  },
}
