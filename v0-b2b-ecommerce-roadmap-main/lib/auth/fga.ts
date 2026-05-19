/**
 * lib/auth/fga.ts
 *
 * Okta FGA (OpenFGA) client + helper functions for ReBAC authorization.
 *
 * The authorization model has 5 types:
 *
 *   user       – a logged-in user (keyed by email)
 *   soldto     – a sold-to account (ST-1001, ST-2001, …)
 *   salesorg   – a sales organisation (IA01, BA01, …)
 *   product    – a product in the catalogue
 *   portal     – the admin portal (singleton: "portal:admin")
 *
 * Key relationships:
 *   user      → member       → soldto
 *   soldto    → entitled_customer → salesorg
 *   salesorg  → (derived) buyer = any member of an entitled soldto
 *   product   → available_in → salesorg
 *   product   → (derived) can_view = any buyer of an available salesorg
 *   user      → admin        → portal
 *
 * ReBAC check chain for "can priya view product p-ia-01?":
 *   user:priya.shah@acme.com  ──member──▶  soldto:ST-1001
 *   soldto:ST-1001  ──entitled_customer──▶  salesorg:IA01
 *   product:p-ia-01  ──available_in──▶  salesorg:IA01
 *   ∴ priya can_view p-ia-01  ✅
 */

import { OpenFgaClient, CredentialsMethod } from "@openfga/sdk"
import type { SalesOrgCode } from "@/lib/types"

// ─────────────────────────── client singleton ────────────────────────────────

function createFgaClient() {
  const apiUrl = process.env.FGA_API_URL
  const storeId = process.env.FGA_STORE_ID
  const modelId = process.env.FGA_MODEL_ID
  const clientId = process.env.FGA_CLIENT_ID
  const clientSecret = process.env.FGA_CLIENT_SECRET
  const tokenIssuer = process.env.FGA_API_TOKEN_ISSUER
  const apiAudience = process.env.FGA_API_AUDIENCE

  if (!apiUrl || !storeId) {
    throw new Error(
      "[FGA] Missing FGA_API_URL or FGA_STORE_ID. " +
        "Set them in .env.local — see lib/auth/fga.ts for details.",
    )
  }

  // Use Client Credentials (machine-to-machine) when running server-side.
  // Okta FGA issues a token scoped to the store.
  const hasClientCreds = clientId && clientSecret && tokenIssuer && apiAudience

  return new OpenFgaClient({
    apiUrl,
    storeId,
    authorizationModelId: modelId,
    ...(hasClientCreds
      ? {
          credentials: {
            method: CredentialsMethod.ClientCredentials,
            config: {
              apiTokenIssuer: tokenIssuer!,
              apiAudience: apiAudience!,
              clientId: clientId!,
              clientSecret: clientSecret!,
            },
          },
        }
      : {}),
  })
}

let _client: OpenFgaClient | null = null

export function getFgaClient(): OpenFgaClient {
  if (!_client) _client = createFgaClient()
  return _client
}

// ─────────────────────────── user ID helper ──────────────────────────────────

/** FGA user identifier — we use email as the stable key. */
export function fgaUserId(email: string): string {
  return `user:${email.toLowerCase()}`
}

// ─────────────────────────── authorization helpers ───────────────────────────

/**
 * Returns the list of SalesOrg codes that the user is a buyer of.
 *
 * Uses ListObjects to traverse:
 *   user → (member of soldto) → (entitled_customer of salesorg) → buyer
 *
 * This replaces reading customer.soldTos[].salesOrgs from demoUsers.
 */
export async function getUserSalesOrgs(email: string): Promise<SalesOrgCode[]> {
  const fga = getFgaClient()
  const response = await fga.listObjects({
    user: fgaUserId(email),
    relation: "buyer",
    type: "salesorg",
  })
  // response.objects = ["salesorg:IA01", "salesorg:BA01", ...]
  return response.objects.map((obj) => obj.replace("salesorg:", "") as SalesOrgCode)
}

/**
 * Returns all product IDs the user is allowed to view.
 *
 * Uses ListObjects — traverses:
 *   user → buyer of salesorg → can_view product (via available_in)
 */
export async function getUserVisibleProductIds(email: string): Promise<string[]> {
  const fga = getFgaClient()
  const response = await fga.listObjects({
    user: fgaUserId(email),
    relation: "can_view",
    type: "product",
  })
  // response.objects = ["product:p-ia-01", "product:p-ba-01", ...]
  return response.objects.map((obj) => obj.replace("product:", ""))
}

/**
 * Point check: can this user view a specific product?
 * Useful for product detail pages.
 */
export async function canViewProduct(email: string, productId: string): Promise<boolean> {
  const fga = getFgaClient()
  const { allowed } = await fga.check({
    user: fgaUserId(email),
    relation: "can_view",
    object: `product:${productId}`,
  })
  return allowed ?? false
}

/**
 * Can this user access the admin portal?
 */
export async function canAccessAdmin(email: string): Promise<boolean> {
  const fga = getFgaClient()
  const { allowed } = await fga.check({
    user: fgaUserId(email),
    relation: "can_access",
    object: "portal:admin",
  })
  return allowed ?? false
}

// ─────────────────────────── tuple builders ──────────────────────────────────

/**
 * Utility types for writing relationship tuples to the FGA store.
 * Used by the seed script.
 */

export type FgaTuple = {
  user: string
  relation: string
  object: string
}

/** Build all tuples for a given demo user's entitlements. */
export function buildUserTuples(
  email: string,
  soldTos: Array<{ id: string; salesOrgs: SalesOrgCode[] }>,
): FgaTuple[] {
  const tuples: FgaTuple[] = []
  const userId = fgaUserId(email)

  for (const soldTo of soldTos) {
    // user is member of soldto
    tuples.push({
      user: userId,
      relation: "member",
      object: `soldto:${soldTo.id}`,
    })

    for (const salesOrgCode of soldTo.salesOrgs) {
      // soldto is an entitled_customer of salesorg
      tuples.push({
        user: `soldto:${soldTo.id}#member`,
        relation: "buyer",
        object: `salesorg:${salesOrgCode}`,
      })
    }
  }

  return tuples
}

/** Build availability tuples for a product (product available_in salesorg). */
export function buildProductTuples(
  productId: string,
  salesOrgCodes: SalesOrgCode[],
): FgaTuple[] {
  return salesOrgCodes.map((code) => ({
    user: `salesorg:${code}`,
    relation: "available_in",
    object: `product:${productId}`,
  }))
}

/** Build admin portal access tuple. */
export function buildAdminTuple(email: string): FgaTuple {
  return {
    user: fgaUserId(email),
    relation: "admin",
    object: "portal:admin",
  }
}
