"use client"

import Link from "next/link"
import { useSession } from "next-auth/react"
import { clearDemoSession } from "@/lib/auth/providers/demo-session"
import { useRouter } from "next/navigation"
import {
  Building07,
  ChevronDown,
  ShoppingCart01,
  User01,
  LogOut01,
  Settings01,
  LifeBuoy01,
  Lock01,
} from "@untitledui/icons"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { usePortal } from "@/lib/store/portal-context"
import { useCart } from "@/lib/store/cart-context"
import { SalesOrgBadge } from "@/components/product/sales-org-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { HeaderNavigation, NavIconButton } from "@/components/layout/header-navigation"
import type { NavItem } from "@/components/layout/header-navigation"

/* ──────────────────────── SiteHeader ────────────────────────── */

export function SiteHeader() {
  const { customer, authUser, activeSoldTo, setActiveSoldToId, currency, defaultSalesOrg, isViewer } = usePortal()
  const { totalItems } = useCart()
  const { data: session } = useSession()
  const router = useRouter()

  const isDemoSession = !!authUser && authUser.provider === "demo"
  const isLoggedIn = !!(session?.user || authUser)

  // Determine persona for admin visibility
  const persona = (session?.user as Record<string, unknown> | undefined)?.persona as string | undefined
              ?? authUser?.attributes?.persona as string | undefined
              ?? ""
  const isAdmin = ["admin", "super_user"].includes(persona) ||
                  (authUser?.roles ?? []).some(r => ["admin", "super_user"].includes(r))

  const userName = session?.user?.name ?? authUser?.name ?? ""
  const userEmail = session?.user?.email ?? authUser?.email ?? ""
  const userInitial = userName ? userName.charAt(0).toUpperCase() : "?"

  function handleSignOut() {
    if (isDemoSession) {
      clearDemoSession()
      router.push("/auth/login")
    } else {
      window.location.href = `/api/auth/signout`
    }
  }

  // ── Nav items — only shown when logged in ──
  const navItems: NavItem[] = isLoggedIn ? [
    { href: "/products",    label: "Products" },
    ...(!isViewer ? [{ href: "/quick-add",  label: "Quick Add" }] : []),
    ...(!isViewer ? [{
      href: "/orders",
      label: "Orders & Quotes",
      items: [
        { href: "/orders", label: "Orders" },
        { href: "/quotes", label: "Quotes" },
      ],
    }] : []),
    { href: "/architecture", label: "Architecture" },
    { href: "/roadmap",      label: "Roadmap" },
    ...(isAdmin ? [{ href: "/admin", label: "Admin" }] : []),
  ] : [
    { href: "/architecture", label: "Architecture" },
    { href: "/roadmap",      label: "Roadmap" },
  ]

  /* ── Logo ── */
  const logo = (
    <Link href="/" className="flex items-center gap-2.5">
      <div className="flex size-8 items-center justify-center rounded-md bg-primary">
        {/* Honeywell "H" mark */}
        <span className="text-[15px] font-black tracking-tighter text-white">H</span>
      </div>
      <div className="hidden flex-col leading-none sm:flex">
        <span className="text-sm font-bold tracking-tight text-foreground">Honeywell</span>
        <span className="text-[12px] font-bold text-primary tracking-wide uppercase">Unified Commerce</span>
      </div>
    </Link>
  )

  /* ── Account card (mobile drawer footer + desktop dropdown) ── */
  const accountCard = isLoggedIn ? (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-secondary/40 p-3">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
        {userInitial}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{userName}</p>
        <p className="truncate text-xs text-muted-foreground">{userEmail}</p>
      </div>
    </div>
  ) : null

  /* ── Trailing slot ── */
  const trailing = (
    <>
      {/* Sold-to switcher — only when logged in, visible at lg+ */}
      {isLoggedIn && customer.soldTos.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="hidden items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs transition-colors hover:bg-secondary lg:flex">
              <Building07 className="size-4 shrink-0 text-muted-foreground" />
              <span className="max-w-[110px] truncate text-foreground">{activeSoldTo.name}</span>
              <Badge variant="secondary" className="font-mono text-[9px]">
                {activeSoldTo.id}
              </Badge>
              <ChevronDown className="size-3.5 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72">
            <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Switch Sold-to
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {customer.soldTos.map((s) => (
              <DropdownMenuItem
                key={s.id}
                onClick={() => setActiveSoldToId(s.id)}
                className="flex cursor-pointer flex-col items-start gap-1.5 py-2"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-medium">{s.name}</span>
                  <span className="font-mono text-[9px] text-muted-foreground">{s.id}</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {s.salesOrgs.map((so) => (
                    <SalesOrgBadge key={so} code={so} />
                  ))}
                </div>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {/* Default sales org + currency pill — only when logged in */}
      {isLoggedIn && (
        <div className="hidden items-center gap-2 rounded-lg border border-border bg-secondary/50 px-3 py-2 text-xs lg:flex">
          <span className="text-muted-foreground">Default:</span>
          <SalesOrgBadge code={defaultSalesOrg} />
          <span className="font-mono font-semibold text-foreground">{currency}</span>
        </div>
      )}

      {/* Cart — only when logged in and not a viewer */}
      {isLoggedIn && !isViewer && (
        <NavIconButton icon={ShoppingCart01} label="Cart" href="/cart">
          {totalItems > 0 && (
            <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
              {totalItems}
            </span>
          )}
        </NavIconButton>
      )}

      {/* Support */}
      <NavIconButton icon={LifeBuoy01} label="Support" href="#" />

      {/* Logged-out: Sign In button */}
      {!isLoggedIn && (
        <Button asChild size="sm" className="gap-2">
          <Link href="/auth/login">
            <Lock01 className="size-4" />
            Sign in
          </Link>
        </Button>
      )}

      {/* Logged-in: Account dropdown */}
      {isLoggedIn && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground ring-2 ring-background transition-all hover:ring-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Account"
            >
              {userInitial}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel className="pb-2">
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold text-foreground">{userName}</span>
                <span className="text-xs text-muted-foreground">{userEmail}</span>
                <span className="mt-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                  {session ? `${(session.user as Record<string,unknown>)?.provider ?? "SSO"} · ${persona || "user"}` : isDemoSession ? `Demo · ${authUser?.roles?.join(", ")}` : ""}
                </span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {/* Sold-to switcher inside account menu — visible on all screen sizes */}
            {customer.soldTos.length > 1 && (
              <>
                <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Switch Sold-to
                </DropdownMenuLabel>
                {customer.soldTos.map((s) => (
                  <DropdownMenuItem
                    key={s.id}
                    onClick={() => setActiveSoldToId(s.id)}
                    className="flex cursor-pointer flex-col items-start gap-1 py-1.5"
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className={`text-xs font-medium ${s.id === activeSoldTo.id ? "text-primary" : ""}`}>{s.name}</span>
                      <span className="font-mono text-[9px] text-muted-foreground">{s.id}</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {s.salesOrgs.map((so) => (
                        <SalesOrgBadge key={so} code={so} />
                      ))}
                    </div>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
              </>
            )}
            <DropdownMenuItem asChild>
              <Link href="/portal" className="flex items-center gap-2 text-sm">
                <User01 className="size-4 text-muted-foreground" /> Portal Demo
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/comparison" className="flex items-center gap-2 text-sm">
                <Settings01 className="size-4 text-muted-foreground" /> Old vs New Flow
              </Link>
            </DropdownMenuItem>
            {isAdmin && (
              <DropdownMenuItem asChild>
                <Link href="/admin" className="flex items-center gap-2 text-sm">
                  <Lock01 className="size-4 text-muted-foreground" /> Admin Dashboard
                </Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleSignOut}
              className="flex items-center gap-2 text-sm text-destructive focus:text-destructive cursor-pointer"
            >
              <LogOut01 className="size-4" /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </>
  )

  return (
    <HeaderNavigation
      logo={logo}
      items={navItems}
      trailingContent={trailing}
      accountContent={accountCard}
    />
  )
}
