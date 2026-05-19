import { Users01, Building07, Key01, Tool02, TrendUp01 } from "@untitledui/icons"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"
import { demoUsers } from "@/lib/data/demo-users"

export default function AdminDashboard() {
  const totalUsers = demoUsers.length
  const totalOrgs = new Set(demoUsers.map((u) => u.customer.company)).size
  const totalSalesOrgs = new Set(demoUsers.flatMap((u) => u.customer.soldTos.flatMap((s) => s.salesOrgs))).size

  const statCards = [
    {
      title: "Total Users",
      value: totalUsers,
      subValue: `${totalUsers} active`,
      icon: Users01,
      href: "/admin/users",
      trend: "Demo data",
      color: "text-blue-600 bg-blue-50",
    },
    {
      title: "Organizations",
      value: totalOrgs,
      subValue: "All active",
      icon: Building07,
      href: "/admin/organizations",
      trend: "Demo data",
      color: "text-emerald-600 bg-emerald-50",
    },
    {
      title: "Sales Orgs",
      value: totalSalesOrgs,
      subValue: "Configured",
      icon: Key01,
      href: "/admin/roles",
      trend: "Demo data",
      color: "text-violet-600 bg-violet-50",
    },
    {
      title: "Tools",
      value: 4,
      subValue: "4 active",
      icon: Tool02,
      href: "/admin/tools",
      trend: "Demo data",
      color: "text-amber-600 bg-amber-50",
    },
  ]

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Admin Dashboard
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Overview of user access control and authorization metrics
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => {
          const Icon = stat.icon
          return (
            <Link key={stat.title} href={stat.href}>
              <Card className="hover:border-primary/30 hover:shadow-md transition-all cursor-pointer">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {stat.title}
                  </CardTitle>
                  <div className={`rounded-lg p-2 ${stat.color}`}>
                    <Icon className="size-4" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-foreground">{stat.value}</span>
                    <span className="text-xs text-muted-foreground">{stat.subValue}</span>
                  </div>
                  <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
                    <TrendUp01 className="size-3" />
                    <span>{stat.trend}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>

      {/* Quick Actions & User List */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Quick Actions</CardTitle>
            <CardDescription>Common administrative tasks</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            <Link
              href="/admin/users"
              className="flex items-center gap-3 rounded-lg border border-border p-3 hover:bg-secondary transition-colors"
            >
              <div className="rounded-lg bg-primary/10 p-2">
                <Users01 className="size-4 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">Manage Users</p>
                <p className="text-xs text-muted-foreground">View and manage user accounts</p>
              </div>
            </Link>
            <Link
              href="/admin/tools"
              className="flex items-center gap-3 rounded-lg border border-border p-3 hover:bg-secondary transition-colors"
            >
              <div className="rounded-lg bg-primary/10 p-2">
                <Tool02 className="size-4 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">Manage Tool Access</p>
                <p className="text-xs text-muted-foreground">Configure application entitlements</p>
              </div>
            </Link>
            <Link
              href="/admin/roles"
              className="flex items-center gap-3 rounded-lg border border-border p-3 hover:bg-secondary transition-colors"
            >
              <div className="rounded-lg bg-primary/10 p-2">
                <Key01 className="size-4 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">Edit Permissions</p>
                <p className="text-xs text-muted-foreground">Update role-based access control</p>
              </div>
            </Link>
          </CardContent>
        </Card>

        {/* Demo Users List */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Demo Users</CardTitle>
            <CardDescription>Registered test accounts and their sales org access</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {demoUsers.map((u) => {
              const orgs = u.customer.soldTos.flatMap((s) => s.salesOrgs)
              return (
                <div key={u.email} className="flex items-start justify-between gap-3 rounded-lg border border-border p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{u.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                    <p className="text-[10px] text-muted-foreground">{u.customer.company}</p>
                  </div>
                  <div className="flex flex-wrap justify-end gap-1 shrink-0">
                    {orgs.map((org) => (
                      <span
                        key={org}
                        className="inline-flex rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px]"
                      >
                        {org}
                      </span>
                    ))}
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
