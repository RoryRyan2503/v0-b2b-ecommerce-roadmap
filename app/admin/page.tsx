"use client"

import { useMemo } from "react"
import Link from "next/link"
import { useSession } from "next-auth/react"
import { usePortal } from "@/lib/store/portal-context"
import { orders } from "@/lib/data/orders"
import { products } from "@/lib/data/products"
import { quotes } from "@/lib/data/quotes"
import { customersByEmail } from "@/lib/data/customers"
import { formatCurrency, formatDate } from "@/lib/format"
import { StatusPill } from "@/components/history/status-pill"
import { SalesOrgBadge } from "@/components/product/sales-org-badge"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  ShoppingBag01,
  Package,
  Users01,
  TrendUp01,
  Lock01,
} from "@untitledui/icons"

// ── Demo user roster ──────────────────────────────────────────────────────────
const DEMO_USERS = [
  { name: "Priya Shah",       email: "priya.shah@acme-demo.com",          persona: "buyer",            roles: ["buyer", "approver"],         company: "ACME Industries" },
  { name: "Miguel Patel",     email: "miguel.patel@bluerock-demo.com",    persona: "admin",            roles: ["admin", "buyer"],            company: "BlueRock Holdings" },
  { name: "Alex Admin",       email: "alex.admin@honeywell-demo.com",     persona: "admin",            roles: ["admin", "super_user"],       company: "Honeywell Internal" },
  { name: "Sam Sales",        email: "sam.sales@ia-demo.com",             persona: "sales_user",       roles: ["sales_user", "buyer"],       company: "IA Division" },
  { name: "Victor Viewer",    email: "victor.viewer@pt-demo.com",         persona: "viewer",           roles: ["viewer"],                    company: "PT Singapore" },
  { name: "Patricia Partner", email: "patricia.partner@partner-demo.com", persona: "external_partner", roles: ["external_partner", "buyer"], company: "Partner Corp" },
]

const personaColor: Record<string, string> = {
  admin:            "bg-red-50 text-red-700 border-red-200",
  super_user:       "bg-purple-50 text-purple-700 border-purple-200",
  buyer:            "bg-blue-50 text-blue-700 border-blue-200",
  approver:         "bg-orange-50 text-orange-700 border-orange-200",
  sales_user:       "bg-teal-50 text-teal-700 border-teal-200",
  viewer:           "bg-gray-50 text-gray-600 border-gray-200",
  external_partner: "bg-amber-50 text-amber-700 border-amber-200",
}

function AccessDenied() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-6 text-center">
      <div className="flex size-16 items-center justify-center rounded-full bg-destructive/10">
        <Lock01 className="size-8 text-destructive" />
      </div>
      <div>
        <h1 className="text-2xl font-bold text-foreground">Access Denied</h1>
        <p className="mt-2 text-sm text-muted-foreground max-w-sm">
          This page is restricted to users with <strong>Admin</strong> or <strong>Super User</strong> permissions.
        </p>
      </div>
      <Button asChild variant="outline">
        <Link href="/">Go to Home</Link>
      </Button>
    </div>
  )
}

export default function AdminDashboard() {
  const { data: session } = useSession()
  const { authUser } = usePortal()

  const persona = (session?.user as Record<string, unknown> | undefined)?.persona as string | undefined
               ?? authUser?.attributes?.persona as string | undefined
               ?? ""
  const roles: string[] = (session?.user as Record<string, unknown> | undefined)?.roles as string[] | undefined
                       ?? authUser?.roles ?? []
  const isAdmin = ["admin", "super_user"].includes(persona) || roles.some(r => ["admin", "super_user"].includes(r))

  const currentUserName = session?.user?.name ?? authUser?.name ?? "Unknown"

  const totalRevenue = useMemo(() => orders.reduce((s, o) => s + o.total, 0), [])
  const openOrders   = useMemo(() => orders.filter(o => !["Delivered", "Cancelled"].includes(o.status)).length, [])

  const ordersByStatus = useMemo(() => {
    const m: Record<string, number> = {}
    for (const o of orders) m[o.status] = (m[o.status] ?? 0) + 1
    return m
  }, [])

  if (!isAdmin) return <AccessDenied />

  return (
    <div className="space-y-8">
      {/* ── Page header ──────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex size-8 items-center justify-center rounded-lg bg-destructive/10">
              <Lock01 className="size-4 text-destructive" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Admin Dashboard</h1>
            <Badge className="bg-red-100 text-red-700 border-red-200 text-[10px] font-semibold uppercase tracking-wide">
              Super User
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            System-wide view — all customers, orders, and products across the platform.
          </p>
        </div>
        <div className="hidden items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs sm:flex shrink-0">
          <div className="size-6 flex items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
            {currentUserName.charAt(0).toUpperCase()}
          </div>
          <div className="flex flex-col leading-none gap-0.5">
            <span className="font-medium text-foreground">{currentUserName}</span>
            <span className="text-muted-foreground capitalize">{persona || "admin"}</span>
          </div>
        </div>
      </div>

      {/* ── KPI cards ────────────────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Total Revenue",
            value: formatCurrency(totalRevenue, "USD"),
            sub: `${orders.length} total orders`,
            icon: TrendUp01,
            color: "text-emerald-600 bg-emerald-50",
          },
          {
            label: "Open Orders",
            value: String(openOrders),
            sub: Object.entries(ordersByStatus).map(([s, c]) => `${c} ${s}`).join(" · "),
            icon: ShoppingBag01,
            color: "text-blue-600 bg-blue-50",
          },
          {
            label: "Products",
            value: String(products.length),
            sub: "across all sales orgs",
            icon: Package,
            color: "text-violet-600 bg-violet-50",
          },
          {
            label: "Customers",
            value: String(Object.keys(customersByEmail).length),
            sub: `${quotes.length} active quotes`,
            icon: Users01,
            color: "text-amber-600 bg-amber-50",
          },
        ].map(({ label, value, sub, icon: Icon, color }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
              <div className={`rounded-lg p-2 ${color}`}>
                <Icon className="size-4" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-foreground">{value}</p>
              <p className="mt-1 truncate text-xs text-muted-foreground">{sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* ── All orders ───────────────────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">All Orders</h2>
            <Badge variant="outline" className="text-[10px]">System-wide · {orders.length} total</Badge>
          </div>
          <Card>
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {orders.map((order) => (
                  <div key={order.id} className="flex items-center gap-4 px-4 py-3 hover:bg-muted/30 transition-colors">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-mono font-medium text-foreground">{order.orderNumber}</span>
                        <StatusPill status={order.status} />
                        <SalesOrgBadge code={order.salesOrg} />
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Sold-to {order.soldToId} · {order.lines.length} line{order.lines.length !== 1 ? "s" : ""} · {formatDate(order.placedAt)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold text-foreground">{formatCurrency(order.total, order.currency)}</p>
                      <p className="text-[10px] font-mono text-muted-foreground">{order.poNumber}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ── Platform users ───────────────────────────────────────────── */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">Platform Users</h2>
            <Badge variant="outline" className="text-[10px]">{DEMO_USERS.length} users</Badge>
          </div>
          <Card>
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {DEMO_USERS.map((u) => (
                  <div key={u.email} className="flex items-center gap-3 px-4 py-3">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                      {u.name.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{u.name}</p>
                      <p className="truncate text-[10px] text-muted-foreground">{u.company}</p>
                    </div>
                    <Badge variant="outline" className={`text-[9px] shrink-0 ${personaColor[u.persona] ?? ""}`}>
                      {u.persona}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── All products ─────────────────────────────────────────────────── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">All Products</h2>
          <Badge variant="outline" className="text-[10px]">System-wide · {products.length} SKUs</Badge>
        </div>
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {products.map((p) => (
                <div key={p.sku} className="flex items-center gap-4 px-4 py-3 hover:bg-muted/30 transition-colors">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-foreground">{p.name}</span>
                      <span className="font-mono text-[10px] text-muted-foreground">{p.sku}</span>
                      <Badge variant="secondary" className="text-[9px]">{p.category}</Badge>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {p.availability.map((a) => (
                        <SalesOrgBadge key={a.salesOrg} code={a.salesOrg} />
                      ))}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold text-foreground">
                      {p.availability[0] ? formatCurrency(p.availability[0].listPrice, p.availability[0].currency) : "—"}
                    </p>
                    <p className="text-[10px] text-muted-foreground">{p.type}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

