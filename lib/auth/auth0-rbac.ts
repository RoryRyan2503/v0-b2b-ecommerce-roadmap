/**
 * ─────────────────────────────────────────────────────────────────────────────
 * AUTH0 RBAC UTILITIES
 * ─────────────────────────────────────────────────────────────────────────────
 * RBAC (Role-Based Access Control) logic for Auth0 roles and permissions.
 * Handles role/permission checks and context building.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import type { SessionUser, Permission } from './types'

/**
 * Auth0 User metadata stored in JWT token
 */
export interface Auth0SessionData {
  userId: string
  email: string
  name?: string
  picture?: string
  roles: string[]
  permissions: string[]
  is_super_user?: boolean
}

/**
 * Check if user has permission for a resource
 * Supports: resource:action format (e.g., "products:view", "orders:approve")
 */
export function hasPermission(
  user: Auth0SessionData | null,
  resource: string,
  action: Permission
): boolean {
  if (!user) return false
  
  // Super users have all permissions
  if (user.is_super_user) return true

  const permissionKey = `${resource}:${action}`
  const adminKey = `${resource}:admin`
  const globalAdmin = '*:admin'

  return (
    user.permissions.includes(permissionKey) ||
    user.permissions.includes(adminKey) ||
    user.permissions.includes(globalAdmin)
  )
}

/**
 * Check if user has specific role
 */
export function hasRole(user: Auth0SessionData | null, roleName: string): boolean {
  if (!user) return false
  return user.roles.includes(roleName)
}

/**
 * Check if user has any of the specified roles
 */
export function hasAnyRole(user: Auth0SessionData | null, roleNames: string[]): boolean {
  if (!user) return false
  return roleNames.some(role => user.roles.includes(role))
}

/**
 * Check if user has all of the specified roles
 */
export function hasAllRoles(user: Auth0SessionData | null, roleNames: string[]): boolean {
  if (!user) return false
  return roleNames.every(role => user.roles.includes(role))
}

/**
 * Check if user can access admin panel
 */
export function canAccessAdmin(user: Auth0SessionData | null): boolean {
  if (!user) return false
  if (user.is_super_user) return true
  return (
    hasRole(user, 'admin') ||
    hasPermission(user, 'admin', 'admin')
  )
}

/**
 * Check if user can manage users (admin function)
 */
export function canManageUsers(user: Auth0SessionData | null): boolean {
  if (!user) return false
  if (user.is_super_user) return true
  return (
    hasPermission(user, 'users', 'admin') ||
    hasPermission(user, 'admin', 'admin')
  )
}

/**
 * Check if user can manage roles
 */
export function canManageRoles(user: Auth0SessionData | null): boolean {
  if (!user) return false
  if (user.is_super_user) return true
  return (
    hasPermission(user, 'roles', 'admin') ||
    hasPermission(user, 'admin', 'admin')
  )
}

/**
 * Check if user can view organization
 */
export function canViewOrganization(
  user: Auth0SessionData | null,
  organizationId: string
): boolean {
  if (!user) return false
  if (user.is_super_user) return true
  
  // Check if user has org:view permission for specific org
  return user.permissions.some(p => 
    p === `organizations:${organizationId}:view` ||
    p === 'organizations:view' ||
    p === '*:admin'
  )
}

/**
 * Convert Auth0 roles to permission strings
 * Maps role names to standard permissions
 */
export function mapRolesToPermissions(roles: string[]): string[] {
  const permissionMap: Record<string, string[]> = {
    admin: ['*:admin', 'admin:admin'],
    approver: ['orders:approve', 'quotes:approve', 'users:view'],
    buyer: ['products:view', 'orders:create', 'cart:create', 'quotes:view'],
    viewer: ['products:view', 'orders:view'],
  }

  const permissions: Set<string> = new Set()

  for (const role of roles) {
    const rolePermissions = permissionMap[role.toLowerCase()]
    if (rolePermissions) {
      rolePermissions.forEach(p => permissions.add(p))
    }
  }

  return Array.from(permissions)
}

/**
 * Build authorization context for a user
 */
export interface AuthorizationContext {
  user: Auth0SessionData | null
  resource: string
  action: Permission
  contextData?: Record<string, unknown>
}

export function buildAuthContext(
  user: Auth0SessionData | null,
  resource: string,
  action: Permission,
  contextData?: Record<string, unknown>
): AuthorizationContext {
  return {
    user,
    resource,
    action,
    contextData,
  }
}

/**
 * Evaluate authorization context
 */
export function evaluateAuthorization(context: AuthorizationContext): boolean {
  const { user, resource, action } = context

  if (!user) return false

  // Super user always has access
  if (user.is_super_user) return true

  // Check explicit permission
  if (hasPermission(user, resource, action)) return true

  // Check admin role
  if (hasRole(user, 'admin') && action !== 'delete') {
    return true
  }

  return false
}

/**
 * Get user's access level for a resource
 * Returns: 'none' | 'view' | 'edit' | 'admin'
 */
export function getUserAccessLevel(
  user: Auth0SessionData | null,
  resource: string
): 'none' | 'view' | 'edit' | 'admin' {
  if (!user) return 'none'
  if (user.is_super_user) return 'admin'

  if (hasPermission(user, resource, 'admin')) return 'admin'
  if (hasPermission(user, resource, 'edit')) return 'edit'
  if (hasPermission(user, resource, 'view')) return 'view'

  return 'none'
}

/**
 * Filter resources based on user permissions
 */
export function filterAccessibleResources<T extends { id: string; resource_type?: string }>(
  user: Auth0SessionData | null,
  resources: T[],
  action: Permission = 'view'
): T[] {
  if (!user) return []
  if (user.is_super_user) return resources

  return resources.filter(resource => {
    const resourceType = resource.resource_type || 'default'
    return hasPermission(user, resourceType, action)
  })
}
