# Auth0 RBAC Architecture Overview

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          AUTHENTICATION FLOW                                │
└─────────────────────────────────────────────────────────────────────────────┘

   User Browser                  Next.js App                    Auth0
        │                              │                            │
        │────────────── Login ────────>│                            │
        │                              │────── OAuth Code ────────>│
        │                              │<──── ID Token + Access ───│
        │                              │     Token + Custom Claims  │
        │<─────── Set Session ─────────│                            │
        │      (with roles/perms)      │                            │
        │                              │                            │

Key Features:
✓ OpenID Connect (OIDC) authentication
✓ Custom ID token claims include roles & permissions
✓ Secure token refresh
✓ Session management via NextAuth


┌─────────────────────────────────────────────────────────────────────────────┐
│                       AUTHORIZATION (RBAC) FLOW                             │
└─────────────────────────────────────────────────────────────────────────────┘

USER LOGIN
   │
   ├─> Authenticate via Auth0
   │
   ├─> Extract roles from ID token
   │   Example: ["admin", "approver"]
   │
   ├─> Map roles to permissions
   │   admin → ["*:admin"]
   │   approver → ["orders:approve", "quotes:approve", "users:view"]
   │
   └─> Store in NextAuth session
       {
         user: { id, email, name, ... },
         roles: ["admin", "approver"],
         permissions: ["*:admin", "orders:approve", ...]
       }


WHEN USER ACCESSES PROTECTED RESOURCE
   │
   ├─> Check AuthContext.hasPermission("resource", "action")
   │
   ├─> For Auth0 users:
   │   - Use auth0-rbac.ts logic
   │   - Super admin bypass with "*:admin"
   │
   ├─> For Okta/Ping users:
   │   - Fallback to existing permission arrays
   │
   └─> Allow/Deny based on result


PERMISSION EVALUATION
   │
   ├─ Format: "resource:action"
   ├─ Examples:
   │  ├─ "products:view" (read products)
   │  ├─ "orders:create" (create order)
   │  ├─ "orders:approve" (approve order)
   │  ├─ "users:admin" (admin users)
   │  └─ "*:admin" (admin everything)
   │
   └─ Hierarchy:
      1. Check exact permission
      2. Check resource:admin
      3. Check *:admin (super admin)


┌─────────────────────────────────────────────────────────────────────────────┐
│                         DATA FLOW ARCHITECTURE                              │
└─────────────────────────────────────────────────────────────────────────────┘

                            AUTH0 TENANT
                                 │
                   ┌─────────────┼─────────────┐
                   │             │             │
                ┌──────┐    ┌────────┐    ┌────────────┐
                │Users │    │ Roles  │    │Permissions │
                └──────┘    └────────┘    └────────────┘
                   │             │             │
                   └─────────────┼─────────────┘
                                 │
                    ┌────────────────────────┐
                    │ Custom ID Token Action │
                    │ (add roles/perms)      │
                    └────────────────────────┘
                                 │
                    ┌────────────────────────┐
                    │   NextAuth.js          │
                    │   (JWT Strategy)       │
                    └────────────────────────┘
                                 │
         ┌──────────────────────────────────────────────┐
         │            JWT Token in Session              │
         │  {                                            │
         │    sub: "auth0|user123",                     │
         │    email: "user@example.com",                │
         │    roles: ["admin"],                         │
         │    "https://honeywell/roles": ["admin"],     │
         │    "https://honeywell/permissions": [...]    │
         │  }                                            │
         └──────────────────────────────────────────────┘
                                 │
         ┌───────────────────────┴───────────────────────┐
         │                                               │
         ▼                                               ▼
   ┌──────────────────┐                         ┌──────────────────┐
   │  React Component │                         │  Server Action   │
   │ (useAuth hook)   │                         │  (auth function) │
   │                  │                         │                  │
   │ useAuth()        │                         │ session = await  │
   │  .hasRole()      │                         │  auth()          │
   │  .hasPermission()│                         │                  │
   │  .canAccessAdmin()                         │ Check roles via  │
   │                  │                         │  getUserRoles()  │
   └──────────────────┘                         └──────────────────┘
         │                                               │
         └───────────────────┬───────────────────────────┘
                             │
                    ┌────────────────────┐
                    │  ALLOW/DENY ACCESS │
                    └────────────────────┘


┌─────────────────────────────────────────────────────────────────────────────┐
│                      FILE & FUNCTION MAPPING                                │
└─────────────────────────────────────────────────────────────────────────────┘

CLIENT LAYER:
  components/auth/auth-provider.tsx
    └─> Provides AuthContext
        ├─ hasPermission(resource, action)
        ├─ hasRole(role)
        ├─ hasAnyRole([roles])
        ├─ canAccessAdmin()
        └─ user, isAuthenticated, signOut

  hooks/use-auth.ts (or lib/auth/hooks.ts)
    └─> useAuth() hook to access AuthContext

  Any React Component
    └─> 'use client'
        ├─ import { useAuth } from '@/lib/auth/hooks'
        ├─ const { user, hasRole, hasPermission } = useAuth()
        └─ Render conditionally

CONFIGURATION LAYER:
  lib/auth/auth.config.ts
    ├─ Add Auth0 provider
    ├─ JWT callback: extract roles from ID token
    ├─ Session callback: add to session
    └─ Middleware: protect routes

SERVER LAYER:
  lib/auth/auth0-integration.ts
    ├─ getAuth0ManagementToken()
    ├─ getUserRoles(userId)
    ├─ getUserPermissions(userId)
    ├─ userHasRole(userId, role)
    └─ userHasPermission(userId, permission)

  lib/auth/auth0-rbac.ts
    ├─ hasPermission(user, resource, action)
    ├─ hasRole(user, role)
    ├─ hasAnyRole(user, roles)
    ├─ canAccessAdmin(user)
    ├─ mapRolesToPermissions(roles)
    └─ evaluateAuthorization(context)

  Server Actions / API Routes
    └─ import { auth } from '@/lib/auth/auth'
       import { getUserRoles } from '@/lib/auth/auth0-integration'
       
       export async function protectedAction() {
         const session = await auth()
         if (!session) return unauthorized()
         
         const roles = await getUserRoles(session.user.id)
         if (!roles.includes('admin')) return forbidden()
         
         // Perform action...
       }


┌─────────────────────────────────────────────────────────────────────────────┐
│                      ROLE & PERMISSION HIERARCHY                            │
└─────────────────────────────────────────────────────────────────────────────┘

                            ADMIN ROLE
                                 │
                         ┌───────┴───────┐
                         │               │
                    *:admin          admin:admin
             (All resources)     (Specific admin)
                         │               │
              ┌──────────┴───────────────┴──────────┐
              │                                    │
         Can perform:                        Examples:
         ✓ View all                         ✓ View anything
         ✓ Create anything                  ✓ Edit users
         ✓ Edit anything                    ✓ Delete roles
         ✓ Delete anything                  ✓ Manage organizations
         ✓ Approve anything
         ✓ Manage users/roles


                         APPROVER ROLE
                                 │
                    ┌────────────┼────────────┐
                    │            │            │
              orders:approve quotes:approve users:view
                    │            │            │
              Can:               │       Can:
              ✓ Approve orders   │       ✓ View user list
              ✓ View orders      │       ✓ View user details
              ✗ Create orders    │       ✗ Edit users
              ✗ Delete orders    │       ✗ Manage roles
                                 │
                         Can approve quotes


                          BUYER ROLE
                                 │
        ┌────────────┬───────────┼───────────┬──────────┐
        │            │           │           │          │
    products:view orders:create orders:view cart:create quotes:view
        │            │           │           │          │
    Can:             │           │           │      Can:
    ✓ View           │       Can: │       Can: │   ✓ View
    ✓ Search     Can:│       ✓ View│   ✓ Create│     quotes
    ✗ Edit       ✓ Create│   ✓ Track │   ✓ Add to cart  ✗ Create
    ✗ Delete     ✓ Submit │   ✗ Edit  │   ✓ Remove  ✗ Edit
                ✗ Delete │   ✗ Approve│   ✗ Approve


                          VIEWER ROLE
                                 │
                          products:view
                                 │
                            Can:
                            ✓ View products
                            ✓ Search
                            ✓ See descriptions
                            ✗ Create anything
                            ✗ Modify anything
                            ✗ Approve anything


┌─────────────────────────────────────────────────────────────────────────────┐
│                      DEPLOYMENT ARCHITECTURE                                │
└─────────────────────────────────────────────────────────────────────────────┘

DEVELOPMENT (localhost:3000)
                │
         ┌──────┴──────┐
         │             │
    Auth0 Dev        App Dev
    Tenant           (Next.js)
    (Cloud)          (Local)
         │             │
         └──────┬──────┘
                │
          oauth/token redirect


STAGING (staging.example.com)
                │
         ┌──────┴──────┐
         │             │
    Auth0 Staging     Staging
    Tenant           Server
    (Cloud)          (Vercel/Container)
         │             │
         └──────┬──────┘
                │
          https://staging.example.com


PRODUCTION (example.com)
                │
         ┌──────┴──────┐
         │             │
    Auth0 Production  Production
    Tenant           Server
    (Cloud)          (Vercel/Container)
         │             │
         └──────┬──────┘
                │
          https://example.com


Key Points:
✓ Auth0 manages authentication (cloud-based)
✓ App manages session & authorization (server-based)
✓ Roles/permissions in Auth0 config
✓ Environment variables vary per deployment
✓ No hard-coded credentials in code
```

---

## Component Dependencies

```
app/
├── layout.tsx
│   └── SessionProvider (from next-auth/react)
│       └── AuthProvider (from components/auth/auth-provider.tsx)
│           └── AuthContext
│
├── page.tsx
│   └── Protected Components
│       └── useAuth() hook
│           ├─ hasRole()
│           ├─ hasPermission()
│           └─ canAccessAdmin()
│
└── admin/
    └── page.tsx
        └── canAccessAdmin() check
            └── Admin Dashboard Components
```

---

## Request/Response Flow

### Client Component Request
```
┌─────────────────────────────────────────────────────┐
│ User clicks "View Admin Panel"                     │
└─────────────────────────────────────────────────────┘
                      │
┌─────────────────────────────────────────────────────┐
│ useAuth() returns:                                 │
│ {                                                  │
│   user: { id, email, roles: ["admin"], ... },     │
│   canAccessAdmin: true                            │
│ }                                                  │
└─────────────────────────────────────────────────────┘
                      │
         ┌────────────┴────────────┐
         │ canAccessAdmin() = true?│
         │                         │
        YES                       NO
         │                         │
         ▼                         ▼
    ┌─────────┐           ┌─────────────┐
    │ Render  │           │ Show "Access│
    │ Admin   │           │  Denied"    │
    │ Panel   │           └─────────────┘
    └─────────┘
```

### Server Action Request
```
┌──────────────────────────────────────┐
│ User calls server action             │
│ approveOrder(orderId)                │
└──────────────────────────────────────┘
                 │
┌──────────────────────────────────────┐
│ session = await auth()               │
│ Check: session.user.id exists?       │
└──────────────────────────────────────┘
                 │
         ┌───────┴────────┐
         │ YES            │ NO
         ▼                ▼
    ┌────────────┐   ┌──────────┐
    │ Get roles: │   │ Throw:   │
    │ getUserRoles│   │ "Not auth│
    │(user.id)   │   │icated"  │
    └────────────┘   └──────────┘
         │
    ┌────┴────────┐
    │ Has approver│
    │ role?       │
    │             │
   YES            NO
    │              │
    ▼              ▼
┌──────┐      ┌─────────┐
│Execute│    │ Throw:  │
│action │    │"Forbid- │
└──────┘     │ den"    │
             └─────────┘
```

---

## Security Considerations

1. **Token Security**
   - Tokens stored in secure HTTP-only cookies (NextAuth default)
   - Never expose tokens in localStorage
   - Rotate tokens on expiration

2. **RBAC Enforcement**
   - Always check permissions on server (not just client)
   - Client-side checks for UX only
   - Server actions must re-verify permissions

3. **Custom Claims**
   - Auth0 custom namespace: `https://honeywell/`
   - Prevents collision with Auth0 reserved claims
   - Claims signed by Auth0 (tamper-proof)

4. **Rate Limiting**
   - Token caching prevents excessive API calls
   - Default: Cache until 5 minutes before expiry
   - Configurable in auth0-integration.ts

5. **Logging & Monitoring**
   - Log all authorization checks in production
   - Monitor failed permission checks
   - Alert on unusual role assignments

---

## Performance Optimization

```
TOKEN CACHING STRATEGY:

1. First Request
   ├─> getAuth0ManagementToken()
   ├─> Call Auth0 API
   ├─> Cache token + expiry
   └─> Return token

2. Subsequent Requests (within 24hrs)
   ├─> Check: is token still valid?
   ├─> YES: Use cached token
   ├─> NO: Request new token
   └─> Update cache

3. Benefits
   ├─> Reduced API calls
   ├─> Faster response times
   ├─> Lower Auth0 quota usage
   └─> Better user experience
```

---

**This architecture is:**
✅ Scalable - Supports unlimited users  
✅ Secure - Enterprise-grade authentication  
✅ Flexible - Works with multiple providers  
✅ Performant - Token caching & optimization  
✅ Maintainable - Centralized authorization logic
