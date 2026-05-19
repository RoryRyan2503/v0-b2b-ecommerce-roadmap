/**
 * app/admin/access-check.tsx
 *
 * Server component that checks FGA before rendering the admin layout.
 * By checking here (server-side) we avoid exposing admin UI to
 * unauthorized users even before client JS runs.
 */

import { auth } from "@/lib/auth/auth"
import { canAccessAdmin } from "@/lib/auth/fga"
import { getDemoUser } from "@/lib/data/demo-users"

/**
 * Returns true if the current session user is allowed to access /admin.
 *
 * Uses FGA when configured, falls back to persona === "Admin" otherwise.
 */
export async function checkAdminAccess(): Promise<boolean> {
  const session = await auth()
  if (!session?.user?.email) return false

  const email = session.user.email

  // If FGA is configured, use it as the authoritative check
  if (process.env.FGA_STORE_ID && process.env.FGA_STORE_ID !== "your_fga_store_id") {
    try {
      return await canAccessAdmin(email)
    } catch {
      // FGA unavailable — fall back to persona
    }
  }

  // Fallback: read persona from demo-users
  const user = getDemoUser(email)
  return user?.customer.persona === "Admin"
}
