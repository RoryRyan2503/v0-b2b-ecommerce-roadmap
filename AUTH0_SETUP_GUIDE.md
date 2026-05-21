# Auth0 RBAC Integration Guide

## Overview
This application now supports **Auth0-based Role-Based Access Control (RBAC)**. Users can log in via Auth0, and their roles and permissions are managed centrally in Auth0.

**Architecture:**
- **Authentication**: NextAuth.js with Auth0 provider
- **Authorization**: Auth0 roles + custom permissions
- **Scope**: All authenticated users inherit their roles from Auth0
- **Fallback**: Supabase still available for additional user metadata (optional)

---

## Step-by-Step Setup

### Phase 1: Auth0 Dashboard Configuration

#### 1.1 Create Auth0 Tenant & Application
1. Go to [Auth0.com](https://auth0.com)
2. Sign in to your tenant or create one
3. Navigate to **Applications** > **Applications**
4. Click **Create Application**
5. Select **Regular Web Application**
6. Name: `B2B E-commerce Portal`
7. Copy your **Client ID** and **Client Secret**

#### 1.2 Configure Application Settings
1. In your application settings:
   - **Allowed Callback URLs**: `http://localhost:3000/api/auth/callback/auth0`
   - **Allowed Logout URLs**: `http://localhost:3000`
   - **CORS**: `http://localhost:3000`
2. Save changes

#### 1.3 Create Roles
1. Navigate to **User Management** > **Roles**
2. Click **Create Role**
3. Create the following roles:

| Role | Description |
|------|-------------|
| `admin` | Full system access, user/role management |
| `approver` | Can approve orders, quotes, and users |
| `buyer` | Can create orders, view products, manage cart |
| `viewer` | Read-only access to products and history |

#### 1.4 Create Permissions
1. Navigate to **User Management** > **Permissions**
2. Create permissions for each resource:

| Permission | Resource | Action |
|-----------|----------|--------|
| `products:view` | Products | view |
| `products:admin` | Products | admin |
| `orders:create` | Orders | create |
| `orders:view` | Orders | view |
| `orders:approve` | Orders | approve |
| `orders:admin` | Orders | admin |
| `users:view` | Users | view |
| `users:admin` | Users | admin |
| `admin:admin` | Admin | admin |

#### 1.5 Assign Permissions to Roles
1. Go to **User Management** > **Roles**
2. Click on each role and assign permissions:

**Admin Role:**
- `*:admin` (Global admin)
- `admin:admin`

**Approver Role:**
- `orders:approve`
- `quotes:approve`
- `users:view`

**Buyer Role:**
- `products:view`
- `orders:create`
- `orders:view`
- `cart:create`

**Viewer Role:**
- `products:view`

#### 1.6 Create Machine-to-Machine Application (for server-side API calls)
1. **Applications** > **Create Application**
2. Select **Machine to Machine**
3. Name: `B2B Portal - API`
4. Authorize for **Auth0 Management API** with scopes:
   - `read:users`
   - `read:roles`
   - `read:permissions`
5. Copy **Client ID** and **Client Secret**

#### 1.7 Add Custom Action to Include Roles in ID Token
1. Navigate to **Actions** > **Library**
2. Click **Create Action**
3. Name: `Add Roles to ID Token`
4. Trigger: **Login / Post-Login**
5. Paste this code:

```javascript
exports.onExecutePostLogin = async (event, api) => {
  const namespace = "https://honeywell";
  
  if (event.authorization) {
    // Add roles
    api.idToken.setCustomClaim(`${namespace}/roles`, event.authorization.roles);
    
    // Add permissions (if you've set them)
    api.idToken.setCustomClaim(`${namespace}/permissions`, event.authorization.permissions);
  }
};
```

6. **Deploy** the action
7. Go to **Flows** > **Login**
8. Drag your custom action into the flow
9. Save

---

### Phase 2: Application Configuration

#### 2.1 Update `.env.local`
Copy from `.env.example` and fill in your Auth0 credentials:

```env
AUTH0_SECRET=generate-a-random-secret-min-32-chars
AUTH0_BASE_URL=http://localhost:3000
AUTH0_ISSUER_BASE_URL=https://your-domain.auth0.com
AUTH0_CLIENT_ID=your-client-id-from-step-1.1
AUTH0_CLIENT_SECRET=your-client-secret-from-step-1.1
AUTH0_MANAGEMENT_API_CLIENT_ID=your-m2m-client-id-from-step-1.6
AUTH0_MANAGEMENT_API_CLIENT_SECRET=your-m2m-client-secret-from-step-1.6
```

**Generate `AUTH0_SECRET`:**
```bash
openssl rand -hex 32
```

#### 2.2 Create Test User
1. Go to **User Management** > **Users**
2. Click **Create User**
3. Email: `test@example.com`
4. Password: (generate secure password)
5. Connection: `Username-Password-Authentication`
6. Click **Roles** tab and assign `admin` role

#### 2.3 Test Authentication
```bash
npm run dev
```

1. Navigate to `http://localhost:3000/auth/login`
2. Click **Auth0**
3. Log in with test user
4. You should be redirected to dashboard with roles/permissions loaded

---

## Usage in Application

### In React Components
```tsx
'use client'
import { useAuth } from '@/lib/auth/hooks'

export function AdminPanel() {
  const { user, hasRole, hasPermission } = useAuth()

  if (!hasRole('admin')) {
    return <div>Access Denied</div>
  }

  return <div>Admin Panel</div>
}
```

### In Server Actions
```tsx
import { getUserByEmail } from '@/lib/auth/authorization'
import { getUserRoles } from '@/lib/auth/auth0-integration'

export async function approveOrder(orderId: string) {
  const user = await getUserByEmail('user@example.com')
  const roles = await getUserRoles(user.id)
  
  if (!roles.includes('approver')) {
    throw new Error('Unauthorized')
  }

  // Approve order...
}
```

### In Middleware
```tsx
// lib/auth/middleware.ts
import { canAccessAdmin } from '@/lib/auth/auth0-rbac'

export function checkAdminAccess(user: Auth0SessionData) {
  if (!canAccessAdmin(user)) {
    throw new Error('Admin access required')
  }
}
```

---

## File Reference

| File | Purpose |
|------|---------|
| `lib/auth/auth0-integration.ts` | Auth0 Management API client |
| `lib/auth/auth0-rbac.ts` | RBAC permission logic |
| `lib/auth/auth.config.ts` | NextAuth configuration with Auth0 provider |
| `components/auth/auth-provider.tsx` | React context for user + Auth0 support |
| `.env.example` | Environment variables template |

---

## Troubleshooting

### Issue: Roles not appearing in token
**Solution**: Ensure custom action is deployed and added to Login flow

### Issue: "Missing Auth0 Management API credentials"
**Solution**: Verify `AUTH0_MANAGEMENT_API_CLIENT_ID` and `AUTH0_MANAGEMENT_API_CLIENT_SECRET` in `.env.local`

### Issue: Login redirect loop
**Solution**: Check Auth0 Allowed Callback URLs match your app domain

### Issue: User not in database
**Solution**: Run `seed-authorization-data.ts` to create users in Supabase if needed

---

## Migration from File-based Auth (Customers.ts)

Old approach (Customers.ts):
- Hard-coded customer data
- Local demo users only
- No persistent authorization

New approach (Auth0):
- ✅ Cloud-based identity provider
- ✅ Centralized role/permission management
- ✅ Scalable to unlimited users
- ✅ Enterprise-ready with MFA, SSO, etc.

---

## Production Deployment

1. **Update URLs**:
   - `AUTH0_BASE_URL=https://yourdomain.com`
   - Auth0 Allowed Callback URLs: `https://yourdomain.com/api/auth/callback/auth0`

2. **Set Environment Variables** on production server

3. **Generate Strong Secrets**:
   - `AUTH0_SECRET`: Use `openssl rand -hex 32`
   - Rotate periodically

4. **Enable MFA** in Auth0 Dashboard

5. **Review Security Policies** with your security team

---

## Additional Resources

- [Auth0 Documentation](https://auth0.com/docs)
- [NextAuth.js Auth0 Provider](https://next-auth.js.org/providers/auth0)
- [RBAC Best Practices](https://auth0.com/docs/manage-users/access-control/rbac)
- [Custom Actions](https://auth0.com/docs/customize/actions)

---

## Support

For issues or questions:
1. Check Auth0 Dashboard logs: **Monitoring** > **Logs**
2. Check application logs: Terminal running `npm run dev`
3. Review NextAuth logs: Set `AUTH0_DEBUG=true`

---

**Last Updated**: May 20, 2026
**Version**: 1.0.0
