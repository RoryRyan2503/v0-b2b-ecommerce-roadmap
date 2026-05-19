/**
 * app/admin/layout.tsx  (Server Component)
 *
 * Performs the FGA access check server-side before rendering anything.
 * Passes isAdmin + userName to the client layout which handles the UI.
 */

import { auth } from "@/lib/auth/auth"
import { checkAdminAccess } from "@/app/admin/access-check"
import { AdminClientLayout } from "@/app/admin/admin-client-layout"

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  const isAdmin = await checkAdminAccess()

  return (
    <AdminClientLayout
      isAdmin={isAdmin}
      userName={session?.user?.name ?? ""}
      userEmail={session?.user?.email ?? ""}
    >
      {children}
    </AdminClientLayout>
  )
}
