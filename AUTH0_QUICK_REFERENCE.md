#!/usr/bin/env node
/**
 * ─────────────────────────────────────────────────────────────────────────────
 * QUICK REFERENCE: Auth0 RBAC Implementation
 * ─────────────────────────────────────────────────────────────────────────────
 * 
 * This guide quickly shows you how to use Auth0 RBAC in your app.
 * For detailed setup, see AUTH0_SETUP_GUIDE.md
 */

// ─────────────────────────────────────────────────────────────────────────────
// 1. CLIENT COMPONENTS: Check Permissions in React
// ─────────────────────────────────────────────────────────────────────────────

// Example 1: Using the AuthContext hook
import { useAuth } from '@/lib/auth/hooks'

export function CheckoutButton() {
  const { hasPermission, isAuthenticated } = useAuth()
  
  if (!isAuthenticated) {
    return <p>Please log in</p>
  }
  
  if (!hasPermission('orders', 'create')) {
    return <p>You don't have permission to create orders</p>
  }
  
  return <button>Proceed to Checkout</button>
}

// Example 2: Role-based UI
import { useAuth } from '@/lib/auth/hooks'

export function AdminDashboard() {
  const { user, hasRole } = useAuth()
  
  if (!hasRole('admin')) {
    return <div>Access Denied</div>
  }
  
  return (
    <div>
      <h1>Admin Dashboard</h1>
      <p>Welcome, {user?.name}</p>
      <UserManagement />
      <RoleManagement />
    </div>
  )
}

// Example 3: Multiple role check
import { useAuth } from '@/lib/auth/hooks'

export function ApprovalSection() {
  const { hasAnyRole } = useAuth()
  
  // Check if user has any of these roles
  if (!hasAnyRole(['admin', 'approver'])) {
    return null
  }
  
  return <ApprovalQueue />
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. SERVER COMPONENTS: Check Auth0 Roles Server-Side
// ─────────────────────────────────────────────────────────────────────────────

// Example 1: In Server Actions
'use server'

import { auth } from '@/lib/auth/auth'
import { getUserRoles } from '@/lib/auth/auth0-integration'

export async function approveOrder(orderId: string) {
  const session = await auth()
  
  if (!session?.user?.id) {
    throw new Error('Not authenticated')
  }
  
  // Fetch roles from Auth0 (server-side)
  const roles = await getUserRoles(session.user.id)
  
  if (!roles.includes('approver') && !roles.includes('admin')) {
    throw new Error('You do not have permission to approve orders')
  }
  
  // Approve order...
}

// Example 2: In API Routes
import { auth } from '@/lib/auth/auth'
import { userHasPermission } from '@/lib/auth/auth0-integration'

export async function GET(request: Request) {
  const session = await auth()
  
  if (!session?.user?.id) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }
  
  // Check specific permission
  const hasAccess = await userHasPermission(session.user.id, 'view')
  
  if (!hasAccess) {
    return Response.json({ error: 'Forbidden' }, { status: 403 })
  }
  
  return Response.json({ data: 'authorized data' })
}

// Example 3: In Layout Components
import { auth } from '@/lib/auth/auth'

export default async function RootLayout({ children }) {
  const session = await auth()
  
  return (
    <html>
      <body>
        {session?.user && (
          <nav>
            <p>Welcome, {session.user.name}</p>
            <AdminLink user={session.user} />
          </nav>
        )}
        {children}
      </body>
    </html>
  )
}

function AdminLink({ user }) {
  if (!user.roles?.includes('admin')) {
    return null
  }
  return <a href="/admin">Admin Dashboard</a>
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. MIDDLEWARE: Protect Routes
// ─────────────────────────────────────────────────────────────────────────────

// middleware.ts is already set up to:
// - Redirect unauthenticated users to /auth/login for protected routes
// - Support both NextAuth and demo sessions

// Protected routes automatically get middleware checking:
const protectedRoutes = [
  "/admin",          // Requires auth + admin role (check in page.tsx)
  "/orders",
  "/quotes",
  "/cart",
  "/checkout",
]

// ─────────────────────────────────────────────────────────────────────────────
// 4. RBAC PERMISSION MAPPING
// ─────────────────────────────────────────────────────────────────────────────

/*
Auth0 Roles → Permissions:

ADMIN Role:
  ✓ *:admin                 (All resources, all actions)
  ✓ admin:admin
  ✓ Can manage users/roles
  
APPROVER Role:
  ✓ orders:approve
  ✓ quotes:approve
  ✓ users:view
  
BUYER Role:
  ✓ products:view
  ✓ orders:create
  ✓ orders:view
  ✓ cart:create
  
VIEWER Role:
  ✓ products:view
  ✓ orders:view (read-only)

Permission Format: "resource:action"
- resource: products, orders, quotes, users, admin, etc.
- action: view, create, edit, delete, approve, admin
*/

// ─────────────────────────────────────────────────────────────────────────────
// 5. COMMON PATTERNS
// ─────────────────────────────────────────────────────────────────────────────

// Pattern 1: Conditional Rendering in Admin Page
import { useAuth } from '@/lib/auth/hooks'
import { redirect } from 'next/navigation'

export default function AdminPage() {
  const { user, canAccessAdmin } = useAuth()
  
  if (!canAccessAdmin()) {
    redirect('/auth/login')
  }
  
  return (
    <div>
      <h1>Admin Panel</h1>
      <UserManagement />
      <RoleManagement />
      <AuditLogs />
    </div>
  )
}

// Pattern 2: Granular Feature Access
import { useAuth } from '@/lib/auth/hooks'

export function OrderApprovalWidget() {
  const { hasPermission } = useAuth()
  
  return (
    <div>
      {hasPermission('orders', 'view') && <OrderList />}
      {hasPermission('orders', 'approve') && <ApprovalActions />}
    </div>
  )
}

// Pattern 3: API Protection with Granular Checks
import { auth } from '@/lib/auth/auth'
import { userHasPermission } from '@/lib/auth/auth0-integration'

export async function POST(request: Request) {
  const session = await auth()
  
  if (!session?.user?.id) {
    return new Response('Unauthorized', { status: 401 })
  }
  
  const body = await request.json()
  
  // Check permission
  const canCreate = await userHasPermission(session.user.id, 'create')
  if (!canCreate) {
    return new Response('Forbidden', { status: 403 })
  }
  
  // Create resource...
  return Response.json({ success: true })
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. TESTING AUTH0 LOCALLY
// ─────────────────────────────────────────────────────────────────────────────

/*
1. Create test users in Auth0 Dashboard:
   - admin@test.com (assign: admin role)
   - buyer@test.com (assign: buyer role)
   - approver@test.com (assign: approver role)

2. Run dev server:
   npm run dev

3. Navigate to http://localhost:3000/auth/login

4. Click "Auth0" button

5. Log in with test user

6. Verify:
   - User session shows correct roles
   - Permissions are enforced on protected pages
   - Admin pages require admin role
   - API routes return 403 for insufficient permissions

7. Check browser console:
   - Session data should include roles/permissions
   - No auth errors in Network tab
*/

// ─────────────────────────────────────────────────────────────────────────────
// 7. ENVIRONMENT VARIABLES CHECKLIST
// ─────────────────────────────────────────────────────────────────────────────

/*
In .env.local, you need:

✓ AUTH0_SECRET
✓ AUTH0_BASE_URL
✓ AUTH0_ISSUER_BASE_URL
✓ AUTH0_CLIENT_ID
✓ AUTH0_CLIENT_SECRET
✓ AUTH0_MANAGEMENT_API_CLIENT_ID
✓ AUTH0_MANAGEMENT_API_CLIENT_SECRET

Optional (for Okta/Ping providers):
- OKTA_CLIENT_ID / OKTA_CLIENT_SECRET / OKTA_ISSUER
- PING_CLIENT_ID / PING_CLIENT_SECRET / PING_ISSUER

Supabase (for additional data):
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY
- SUPABASE_SERVICE_ROLE_KEY
*/

// ─────────────────────────────────────────────────────────────────────────────
// 8. TROUBLESHOOTING
// ─────────────────────────────────────────────────────────────────────────────

/*
Problem: "useAuth is undefined"
→ Make sure component has 'use client' directive at the top

Problem: "Roles are empty"
→ Check Auth0 custom action is deployed and in Login flow
→ Verify custom action code has correct namespace: "https://honeywell"

Problem: "API says forbidden even though I have role"
→ Make sure you're checking correct permission format: "resource:action"
→ Verify role is assigned in Auth0 Dashboard

Problem: "Cannot fetch user roles"
→ Check AUTH0_MANAGEMENT_API_CLIENT_ID and SECRET are correct
→ Verify M2M app has Auth0 Management API permission

Problem: "Login redirects to /auth/error"
→ Check AUTH0_ISSUER_BASE_URL is correct
→ Verify Allowed Callback URLs in Auth0 matches your app URL
*/

// ─────────────────────────────────────────────────────────────────────────────
// 9. USEFUL IMPORTS
// ─────────────────────────────────────────────────────────────────────────────

/*
// Client-side hooks:
import { useAuth } from '@/lib/auth/hooks'
// useAuth().hasRole('admin')
// useAuth().hasPermission('orders', 'view')
// useAuth().user
// useAuth().isAuthenticated

// Server-side functions:
import { auth } from '@/lib/auth/auth'
// const session = await auth()

// Auth0 integration:
import { 
  getUserRoles,
  getUserPermissions,
  userHasPermission,
  getAuth0ManagementToken,
} from '@/lib/auth/auth0-integration'

// RBAC utilities:
import {
  hasPermission,
  hasRole,
  canAccessAdmin,
  mapRolesToPermissions,
} from '@/lib/auth/auth0-rbac'

// Types:
import type { Auth0SessionData } from '@/lib/auth/auth0-rbac'
import type { SessionUser } from '@/lib/auth/types'
*/

// ─────────────────────────────────────────────────────────────────────────────
// DOCUMENTATION LINKS
// ─────────────────────────────────────────────────────────────────────────────
/*
Full Setup Guide: AUTH0_SETUP_GUIDE.md
Integration Code: lib/auth/auth0-integration.ts
RBAC Logic: lib/auth/auth0-rbac.ts
NextAuth Config: lib/auth/auth.config.ts
*/
