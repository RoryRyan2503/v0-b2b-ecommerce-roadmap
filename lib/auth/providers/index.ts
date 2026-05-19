/**
 * ─────────────────────────────────────────────────────────────────────────────
 * PROVIDER REGISTRY
 * ─────────────────────────────────────────────────────────────────────────────
 * Single source of truth for all registered IAM providers.
 *
 * TO ADD A NEW PROVIDER:
 *   1. Create lib/auth/providers/<name>.ts implementing AuthProviderDefinition
 *   2. Import it here and add to REGISTERED_PROVIDERS array
 *   3. It will automatically appear as a tab on the login page
 * ─────────────────────────────────────────────────────────────────────────────
 */

export type { UnifiedAuthUser, AuthResult, AuthProviderDefinition, ProviderId } from "./types"
export { DEMO_SESSION_KEY, DEMO_SESSION_COOKIE } from "./types"
export { DEMO_USERS, demoProvider } from "./demo"
export { normalizeOktaUser, oktaProvider } from "./okta-provider"
export { normalizePingProfile, pingProvider } from "./ping"
export { setDemoSession, clearDemoSession, getDemoSession, getDemoUser, hasDemoSession } from "./demo-session"

import type { AuthProviderDefinition } from "./types"
import { demoProvider } from "./demo"
import { oktaProvider } from "./okta-provider"
import { pingProvider } from "./ping"

/**
 * Ordered list of all registered providers.
 * Order determines display order in the login UI.
 *
 * Add new providers here:
 */
export const REGISTERED_PROVIDERS: AuthProviderDefinition[] = [
  demoProvider,
  oktaProvider,
  pingProvider,
  // --- Future providers ---
  // microsoftEntraProvider,
  // forgerockProvider,
  // auth0Provider,
  // sailpointProvider,
  // cyberarkProvider,
]

/**
 * Get a provider by ID.
 */
export function getProvider(id: string): AuthProviderDefinition | undefined {
  return REGISTERED_PROVIDERS.find((p) => p.id === id)
}

/**
 * Get all enterprise (non-demo) providers.
 */
export function getEnterpriseProviders(): AuthProviderDefinition[] {
  return REGISTERED_PROVIDERS.filter((p) => p.isEnterprise)
}
