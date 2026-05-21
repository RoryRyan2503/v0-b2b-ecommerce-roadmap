/**
 * ─────────────────────────────────────────────────────────────────────────────
 * AUTH0 INTEGRATION
 * ─────────────────────────────────────────────────────────────────────────────
 * Handles Auth0 API calls for user roles, permissions, and metadata.
 * Uses Management API with Machine-to-Machine authentication.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { cache } from 'react'

interface Auth0ManagementToken {
  access_token: string
  token_type: string
  expires_in: number
  scope: string
}

interface Auth0User {
  user_id: string
  email: string
  name?: string
  picture?: string
  [key: string]: unknown
}

interface Auth0Role {
  id: string
  name: string
  description?: string
}

interface Auth0Permission {
  id: string
  name: string
  description?: string
  resource_server_identifier: string
}

/**
 * Get Auth0 Management API token (M2M flow)
 * Cached for performance — Auth0 tokens typically have 24hr expiry
 */
let cachedToken: { token: string; expiresAt: number } | null = null

export async function getAuth0ManagementToken(): Promise<string> {
  const now = Date.now()
  
  // Return cached token if still valid (with 5-min buffer)
  if (cachedToken && cachedToken.expiresAt > now + 300000) {
    return cachedToken.token
  }

  const domain = process.env.AUTH0_ISSUER_BASE_URL
  const clientId = process.env.AUTH0_MANAGEMENT_API_CLIENT_ID
  const clientSecret = process.env.AUTH0_MANAGEMENT_API_CLIENT_SECRET

  if (!domain || !clientId || !clientSecret) {
    throw new Error('Missing Auth0 Management API credentials')
  }

  const response = await fetch(`${domain}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      audience: `${domain}/api/v2/`,
      grant_type: 'client_credentials',
    }),
  })

  if (!response.ok) {
    throw new Error(`Failed to get Auth0 management token: ${response.statusText}`)
  }

  const data = (await response.json()) as Auth0ManagementToken
  cachedToken = {
    token: data.access_token,
    expiresAt: now + data.expires_in * 1000,
  }

  return data.access_token
}

/**
 * Get user by Auth0 ID
 */
export async function getAuth0User(userId: string): Promise<Auth0User | null> {
  try {
    const token = await getAuth0ManagementToken()
    const domain = process.env.AUTH0_ISSUER_BASE_URL

    const response = await fetch(`${domain}/api/v2/users/${encodeURIComponent(userId)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (!response.ok) return null
    return (await response.json()) as Auth0User
  } catch (error) {
    console.error('Error fetching Auth0 user:', error)
    return null
  }
}

/**
 * Get user roles from Auth0
 */
export async function getUserRoles(userId: string): Promise<string[]> {
  try {
    const token = await getAuth0ManagementToken()
    const domain = process.env.AUTH0_ISSUER_BASE_URL

    const response = await fetch(
      `${domain}/api/v2/users/${encodeURIComponent(userId)}/roles`,
      { headers: { Authorization: `Bearer ${token}` } }
    )

    if (!response.ok) return []
    const roles = (await response.json()) as Auth0Role[]
    return roles.map(r => r.name)
  } catch (error) {
    console.error('Error fetching Auth0 user roles:', error)
    return []
  }
}

/**
 * Get user permissions from Auth0
 * Includes role-based and direct user permissions
 */
export async function getUserPermissions(userId: string): Promise<string[]> {
  try {
    const token = await getAuth0ManagementToken()
    const domain = process.env.AUTH0_ISSUER_BASE_URL

    const response = await fetch(
      `${domain}/api/v2/users/${encodeURIComponent(userId)}/permissions`,
      { headers: { Authorization: `Bearer ${token}` } }
    )

    if (!response.ok) return []
    const permissions = (await response.json()) as Auth0Permission[]
    return permissions.map(p => `${p.resource_server_identifier}:${p.name}`)
  } catch (error) {
    console.error('Error fetching Auth0 user permissions:', error)
    return []
  }
}

/**
 * Get role details with permissions
 */
export async function getRoleWithPermissions(roleId: string): Promise<{
  id: string
  name: string
  permissions: string[]
} | null> {
  try {
    const token = await getAuth0ManagementToken()
    const domain = process.env.AUTH0_ISSUER_BASE_URL

    const [roleRes, permRes] = await Promise.all([
      fetch(`${domain}/api/v2/roles/${encodeURIComponent(roleId)}`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
      fetch(`${domain}/api/v2/roles/${encodeURIComponent(roleId)}/permissions`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
    ])

    if (!roleRes.ok || !permRes.ok) return null

    const role = (await roleRes.json()) as Auth0Role
    const permissions = (await permRes.json()) as Auth0Permission[]

    return {
      id: role.id,
      name: role.name,
      permissions: permissions.map(p => `${p.resource_server_identifier}:${p.name}`),
    }
  } catch (error) {
    console.error('Error fetching Auth0 role:', error)
    return null
  }
}

/**
 * Check if user has specific role
 */
export async function userHasRole(userId: string, roleName: string): Promise<boolean> {
  const roles = await getUserRoles(userId)
  return roles.includes(roleName)
}

/**
 * Check if user has specific permission
 */
export async function userHasPermission(userId: string, permissionName: string): Promise<boolean> {
  const permissions = await getUserPermissions(userId)
  return permissions.some(p => p.endsWith(`:${permissionName}`))
}

/**
 * Get all roles in Auth0 tenant
 */
export async function getAllRoles(): Promise<Auth0Role[]> {
  try {
    const token = await getAuth0ManagementToken()
    const domain = process.env.AUTH0_ISSUER_BASE_URL

    const response = await fetch(`${domain}/api/v2/roles?per_page=100`, {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (!response.ok) return []
    return (await response.json()) as Auth0Role[]
  } catch (error) {
    console.error('Error fetching Auth0 roles:', error)
    return []
  }
}
