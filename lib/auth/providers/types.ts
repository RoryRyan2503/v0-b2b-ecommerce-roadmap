/**
 * ─────────────────────────────────────────────────────────────────────────────
 * UNIFIED AUTH PROVIDER TYPES
 * ─────────────────────────────────────────────────────────────────────────────
 * This is the shared contract for ALL authentication providers in this app.
 * Every provider (Demo, Okta, Ping, etc.) must normalize its user to this shape.
 *
 * Designed to support future authorization models:
 *   - RBAC  → roles[]
 *   - ABAC  → attributes{}
 *   - ReBAC → relationships{}
 *   - Zanzibar/FGAC → future policy object
 * ─────────────────────────────────────────────────────────────────────────────
 */

/** Supported provider IDs — add new providers here */
export type ProviderId = "demo" | "okta" | "ping" | string

/** The unified user shape every provider must map to */
export interface UnifiedAuthUser {
  /** Which IAM provider authenticated this user */
  provider: ProviderId

  /** Unique user identifier (from the provider) */
  userId: string

  /** Full display name */
  name: string

  /** Email address */
  email: string

  /**
   * RBAC: roles assigned to the user.
   * e.g. ["admin", "buyer", "approver"]
   */
  roles: string[]

  /**
   * ABAC: attribute bag for fine-grained access policies.
   *
   * Identity attrs:  honId, contactId, userType, persona, isSuperUser, portalStatus
   * Org attrs:       company, accountId, accountNumber, erpNumber, accountType
   * Geo attrs:       region, country, state, city, language
   * Commerce attrs:  salesOrgs[], activeSalesArea, lineOfBusiness[], defaultSalesOrg, paymentTerms
   * Security attrs:  clearance, employeeType, userRole, partnerTier, contractId, spendLimit
   * Tool attrs:      toolAccess[] — IDs of approved tools (gates UI & API access)
   */
  attributes: Record<string, string | string[] | boolean | number>

  /**
   * ReBAC / Zanzibar-style relationships.
   * e.g. {
   *   soldTos:    ["ST-1001", "ST-1002"],   // data-level isolation
   *   memberOf:   ["org:honeywell"],         // org membership
   *   manages:    ["sales-team"],            // hierarchy
   *   approves:   ["demo-sales"],            // approval chain
   *   partnerOf:  ["org:honeywell"],         // partner relationship
   * }
   */
  relationships?: Record<string, string[]>

  /** Raw token/profile data from the provider (optional, for debugging & tool detail) */
  rawProfile?: Record<string, unknown>
}

/** Result returned after a login attempt */
export interface AuthResult {
  success: boolean
  user?: UnifiedAuthUser
  error?: string
  redirectTo?: string
}

/**
 * The interface every provider MUST implement.
 * Add a new IAM provider by creating a class that satisfies this contract.
 */
export interface AuthProviderDefinition {
  /** Unique machine-readable ID */
  id: ProviderId

  /** Human-readable display name (shown in UI) */
  name: string

  /** Short description for the login page */
  description: string

  /** Whether the provider is fully configured and usable */
  enabled: boolean

  /** Whether it's a real SSO provider (true) or mock/demo (false) */
  isEnterprise: boolean

  /** Provider-specific login. Handles redirect or returns AuthResult */
  login(options?: Record<string, unknown>): Promise<AuthResult> | void

  /** Provider-specific logout */
  logout?(redirectTo?: string): Promise<void> | void

  /** Get currently authenticated user (if session exists) */
  getUser?(): Promise<UnifiedAuthUser | null>
}

/** Stored in localStorage / cookie for demo sessions */
export const DEMO_SESSION_KEY = "unified_auth_demo_session"
export const DEMO_SESSION_COOKIE = "demo_auth_session"
