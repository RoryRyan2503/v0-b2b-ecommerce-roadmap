'use client'

import { useCallback, useMemo, useState, useEffect, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { AuthContext, type AuthContextValue } from '@/lib/auth/hooks'
import type { SessionUser, Permission } from '@/lib/auth/types'
import {
  hasPermission as checkAuth0Permission,
  hasRole as checkAuth0Role,
  hasAnyRole as checkAuth0AnyRole,
  canAccessAdmin,
} from '@/lib/auth/auth0-rbac'
import type { Auth0SessionData } from '@/lib/auth/auth0-rbac'

interface AuthProviderProps {
  children: ReactNode
  initialUser: SessionUser | null
}

export function AuthProvider({ children, initialUser }: AuthProviderProps) {
  const [user, setUser] = useState<SessionUser | null>(initialUser)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const isAuthenticated = useMemo(() => !!user, [user])

  // Support both traditional permissions array and Auth0 RBAC
  const hasPermission = useCallback((resource: string, action: Permission): boolean => {
    if (!user) return false
    if (user.is_super_user) return true

    // For Auth0 provider, use Auth0 RBAC logic
    if (user.provider === 'auth0') {
      const auth0User: Auth0SessionData = {
        userId: user.id,
        email: user.email || '',
        name: user.name,
        picture: user.image,
        roles: user.roles || [],
        permissions: user.permissions || [],
        is_super_user: user.is_super_user,
      }
      return checkAuth0Permission(auth0User, resource, action)
    }

    // Fallback for other providers (Okta, Ping)
    const permissionKey = `${resource}:${action}`
    const adminKey = `${resource}:admin`
    const globalAdmin = '*:admin'

    return (
      user.permissions?.includes(permissionKey) ||
      user.permissions?.includes(adminKey) ||
      user.permissions?.includes(globalAdmin) ||
      false
    )
  }, [user])

  const hasRole = useCallback((role: string): boolean => {
    if (!user) return false
    return user.roles?.includes(role) ?? false
  }, [user])

  const hasAnyRole = useCallback((roles: string[]): boolean => {
    if (!user) return false
    return roles.some(role => user.roles?.includes(role))
  }, [user])

  const canAccessAdmin = useCallback((): boolean => {
    if (!user) return false
    if (user.is_super_user) return true

    if (user.provider === 'auth0') {
      const auth0User: Auth0SessionData = {
        userId: user.id,
        email: user.email || '',
        name: user.name,
        picture: user.image,
        roles: user.roles || [],
        permissions: user.permissions || [],
        is_super_user: user.is_super_user,
      }
      return canAccessAdmin(auth0User)
    }

    return hasRole('admin')
  }, [user, hasRole])

  const canAccessTool = useCallback((toolId: string): boolean => {
    if (!user) return false
    if (user.is_super_user) return true
    // Tool access would be checked via API in real implementation
    return true
  }, [user])

  const signOut = useCallback(async () => {
    setIsLoading(true)
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
      setUser(null)
      router.push('/auth/login')
    } finally {
      setIsLoading(false)
    }
  }, [router])

  const value: AuthContextValue = useMemo(() => ({
    user,
    isLoading,
    isAuthenticated,
    hasPermission,
    hasRole,
    hasAnyRole,
    canAccessAdmin,
    canAccessTool,
    signOut,
  }), [user, isLoading, isAuthenticated, hasPermission, hasRole, hasAnyRole, canAccessAdmin, canAccessTool, signOut])

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

  const signOut = useCallback(async () => {
    setIsLoading(true)
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
      setUser(null)
      router.push('/auth/login')
    } finally {
      setIsLoading(false)
    }
  }, [router])

  const value: AuthContextValue = useMemo(() => ({
    user,
    isLoading,
    isAuthenticated,
    hasPermission,
    hasRole,
    hasAnyRole,
    canAccessTool,
    signOut,
  }), [user, isLoading, isAuthenticated, hasPermission, hasRole, hasAnyRole, canAccessTool, signOut])

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
