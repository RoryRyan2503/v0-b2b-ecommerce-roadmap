"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { 
  Users01, 
  Building07, 
  Key01, 
  Settings01, 
  Shield01, 
  Tool02,
  FileCheck02,
  BarChart07,
  ChevronRight,
  AlertCircle,
  Lock01
} from "@untitledui/icons"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

const adminNav = [
  { href: "/admin",              label: "Dashboard",       icon: BarChart07,  exact: true },
  { href: "/admin/users",        label: "Users",           icon: Users01 },
  { href: "/admin/organizations",label: "Organizations",   icon: Building07 },
  { href: "/admin/roles",        label: "Roles",           icon: Key01 },
  { href: "/admin/permissions",  label: "Permission Matrix", icon: Key01 },
  { href: "/admin/tools",        label: "Tool Access",     icon: Tool02 },
  { href: "/admin/audit",        label: "Audit Log",       icon: FileCheck02 },
  { href: "/admin/settings",     label: "Settings",        icon: Settings01 },
]

interface AdminClientLayoutProps {
  children: React.ReactNode
  /** Determined server-side via FGA (or persona fallback). */
  isAdmin: boolean
  userName: string
  userEmail: string
}

export function AdminClientLayout({
  children,
  isAdmin,
  userName,
  userEmail,
}: AdminClientLayoutProps) {
  const pathname = usePathname()

  if (!userEmail) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4">
        <div className="text-center max-w-md">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <AlertCircle className="size-6" />
          </div>
          <h2 className="text-xl font-semibold mb-2">Authentication Required</h2>
          <p className="text-muted-foreground mb-4">
            You need to sign in to access the Admin Portal.
          </p>
          <Button asChild>
            <Link href="/auth/login?callbackUrl=/admin">Sign in</Link>
          </Button>
        </div>
      </div>
    )
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4">
        <div className="text-center max-w-md">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <Lock01 className="size-8" />
          </div>
          <h2 className="text-2xl font-semibold mb-3">Access Denied</h2>
          <p className="text-muted-foreground mb-2">
            You don&apos;t have permission to access the Admin Portal.
          </p>
          <p className="text-sm text-muted-foreground mb-6">
            Signed in as <span className="font-medium text-foreground">{userName}</span>.
            Admin access is restricted to administrators only.
          </p>
          <Button asChild variant="outline">
            <Link href="/products">Go to Products</Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)]">
      <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 border-r border-border bg-card lg:block overflow-y-auto">
        <div className="flex flex-col gap-1 p-4">
          <div className="flex items-center gap-2 px-3 py-2 mb-2">
            <Shield01 className="size-5 text-primary" />
            <span className="text-sm font-semibold text-foreground">Admin Portal</span>
          </div>

          {userEmail && (
            <div className="mb-4 px-3 py-2 rounded-lg bg-secondary/50 border border-border">
              <p className="text-xs font-medium text-foreground truncate">{userName}</p>
              <p className="text-[10px] text-muted-foreground truncate">{userEmail}</p>
              <p className="text-[10px] text-primary mt-1">Administrator</p>
            </div>
          )}

          <nav className="flex flex-col gap-1">
            {adminNav.map((item) => {
              const Icon = item.icon
              const isActive = "exact" in item && item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href)

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                    isActive
                      ? "bg-primary/10 text-primary font-medium"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}
                >
                  <Icon className={cn(
                    "size-4 shrink-0",
                    isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                  )} />
                  <span className="flex-1">{item.label}</span>
                  {isActive && <ChevronRight className="size-4 text-primary" />}
                </Link>
              )
            })}
          </nav>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <div className="px-6 py-8">{children}</div>
      </main>
    </div>
  )
}
