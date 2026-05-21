"use client"

import { useState, Suspense } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import {
  Shield,
  ChevronRight,
  User,
  Building2,
  Lock,
  Zap,
  CheckCircle2,
  AlertCircle,
  Info,
  ExternalLink,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { DEMO_USERS, demoProvider } from "@/lib/auth/providers/demo"
import { signIn as nextAuthSignIn } from "next-auth/react"
import type { UnifiedAuthUser } from "@/lib/auth/providers/types"

// ─── Provider status badge ──────────────────────────────────────────────────

function ProviderBadge({ enabled }: { enabled: boolean }) {
  return enabled ? (
    <Badge variant="secondary" className="gap-1 text-xs bg-green-50 text-green-700 border border-green-200">
      <CheckCircle2 className="size-3" /> Configured
    </Badge>
  ) : (
    <Badge variant="secondary" className="gap-1 text-xs bg-amber-50 text-amber-700 border border-amber-200">
      <AlertCircle className="size-3" /> Not Configured
    </Badge>
  )
}

// ─── Role pill ──────────────────────────────────────────────────────────────

function RolePill({ role }: { role: string }) {
  const colors: Record<string, string> = {
    admin: "bg-red-50 text-red-700 border-red-200",
    super_user: "bg-purple-50 text-purple-700 border-purple-200",
    buyer: "bg-blue-50 text-blue-700 border-blue-200",
    approver: "bg-orange-50 text-orange-700 border-orange-200",
    procurement_user: "bg-teal-50 text-teal-700 border-teal-200",
    viewer: "bg-gray-50 text-gray-600 border-gray-200",
    external_partner: "bg-yellow-50 text-yellow-700 border-yellow-200",
  }
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${colors[role] ?? "bg-gray-50 text-gray-600 border-gray-200"}`}>
      {role.replace(/_/g, " ")}
    </span>
  )
}

// ─── User preview card ───────────────────────────────────────────────────────

function UserPreviewCard({ user }: { user: UnifiedAuthUser }) {
  return (
    <div className="rounded-lg border border-border bg-secondary/30 p-4 space-y-3">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-sm">
          {user.name.charAt(0)}
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">{user.name}</p>
          <p className="text-xs text-muted-foreground">{user.email}</p>
        </div>
      </div>

      <div className="space-y-2">
        {/* Roles — RBAC */}
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">Roles (RBAC)</p>
          <div className="flex flex-wrap gap-1">
            {user.roles.map((r) => <RolePill key={r} role={r} />)}
          </div>
        </div>

        {/* Attributes — ABAC */}
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">Attributes (ABAC)</p>
          <div className="flex flex-wrap gap-1">
            {Object.entries(user.attributes).slice(0, 4).map(([k, v]) => (
              <span key={k} className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-[10px] font-mono text-muted-foreground">
                {k}: {String(v)}
              </span>
            ))}
          </div>
        </div>

        {/* Relationships — ReBAC */}
        {user.relationships && Object.keys(user.relationships).length > 0 && (
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">Relationships (ReBAC)</p>
            <div className="flex flex-wrap gap-1">
              {Object.entries(user.relationships).slice(0, 3).map(([rel, targets]) => (
                <span key={rel} className="inline-flex items-center rounded-md bg-muted px-2 py-0.5 text-[10px] font-mono text-muted-foreground">
                  {rel}: [{targets.join(", ")}]
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── DEMO TAB ────────────────────────────────────────────────────────────────

function DemoTab({ callbackUrl }: { callbackUrl: string }) {
  const router = useRouter()
  const [selectedUserId, setSelectedUserId] = useState<string>("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const selectedUser = DEMO_USERS.find((u) => u.userId === selectedUserId) ?? null

  const handleDemoLogin = async () => {
    if (!selectedUserId) return
    setIsLoading(true)
    setError(null)
    try {
      const result = await demoProvider.login({ userId: selectedUserId, callbackUrl })
      if (result?.success && result.redirectTo) {
        router.push(result.redirectTo)
      } else if (!result?.success) {
        setError(result?.error ?? "Demo login failed")
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Info banner */}
      <div className="flex gap-2 rounded-lg bg-blue-50 border border-blue-200 p-3">
        <Info className="size-4 text-blue-600 shrink-0 mt-0.5" />
        <p className="text-xs text-blue-800">
          Bypasses real authentication. Each mock user carries pre-configured <strong>roles</strong>, <strong>attributes</strong>, and <strong>relationships</strong> for showcasing RBAC, ABAC, ReBAC and Zanzibar-style FGAC.
        </p>
      </div>

      {/* User selector */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">Select Mock User</label>
        <Select value={selectedUserId} onValueChange={setSelectedUserId}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Choose a demo user..." />
          </SelectTrigger>
          <SelectContent>
            {DEMO_USERS.map((user) => (
              <SelectItem key={user.userId} value={user.userId}>
                <div className="flex items-center gap-2">
                  <User className="size-3.5 text-muted-foreground" />
                  <span>{user.name}</span>
                  <span className="text-muted-foreground text-xs">— {user.roles[0]}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* User preview */}
      {selectedUser && <UserPreviewCard user={selectedUser} />}

      {/* Error */}
      {error && (
        <div className="flex gap-2 rounded-lg bg-destructive/10 border border-destructive/20 p-3">
          <AlertCircle className="size-4 text-destructive shrink-0 mt-0.5" />
          <p className="text-xs text-destructive">{error}</p>
        </div>
      )}

      {/* Login button */}
      <Button className="w-full gap-2 h-11" onClick={handleDemoLogin} disabled={isLoading || !selectedUser}>
        {isLoading ? (
          <><div className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> Signing in...</>
        ) : (
          <><Zap className="size-4" /> {selectedUser ? `Sign in as ${selectedUser.name}` : "Select a user above"}</>
        )}
      </Button>
    </div>
  )
}

// ─── OKTA TAB ────────────────────────────────────────────────────────────────

function OktaTab({ callbackUrl }: { callbackUrl: string }) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isOktaConfigured = process.env.NEXT_PUBLIC_OKTA_ENABLED === "true"

  const handleOktaLogin = () => {
    setIsLoading(true)
    nextAuthSignIn("okta", { callbackUrl: callbackUrl || "/" })
  }

  return (
    <div className="space-y-4">
      {/* Config status */}
      <div className={`flex gap-2 rounded-lg border p-3 ${isOktaConfigured ? "bg-green-50 border-green-200" : "bg-amber-50 border-amber-200"}`}>
        {isOktaConfigured ? (
          <CheckCircle2 className="size-4 text-green-600 shrink-0 mt-0.5" />
        ) : (
          <AlertCircle className="size-4 text-amber-600 shrink-0 mt-0.5" />
        )}
        <div className="text-xs">
          {isOktaConfigured ? (
            <p className="text-green-800">Okta is configured. Click below to initiate the OIDC redirect flow.</p>
          ) : (
            <p className="text-amber-800">
              Okta is not fully configured. Add <code className="font-mono bg-amber-100 px-1 rounded">OKTA_CLIENT_ID</code>, <code className="font-mono bg-amber-100 px-1 rounded">OKTA_CLIENT_SECRET</code>, <code className="font-mono bg-amber-100 px-1 rounded">OKTA_ISSUER</code> and <code className="font-mono bg-amber-100 px-1 rounded">AUTH_SECRET</code> to <code className="font-mono bg-amber-100 px-1 rounded">.env.local</code>.
            </p>
          )}
        </div>
      </div>

      {/* Provider info */}
      <div className="rounded-lg border border-border bg-secondary/30 p-4 space-y-3">
        <div className="flex items-center gap-3">
          {/* Okta logo */}
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#007DC1]/10">
            <svg viewBox="0 0 24 24" className="size-5 fill-[#007DC1]">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm0-14c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6zm0 10c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4z"/>
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold">Okta Identity Engine</p>
            <p className="text-xs text-muted-foreground">OIDC / OAuth 2.0 · Redirect flow</p>
          </div>
        </div>
        <Separator />
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div><span className="text-muted-foreground">Protocol:</span><span className="ml-1 font-medium">OIDC</span></div>
          <div><span className="text-muted-foreground">Flow:</span><span className="ml-1 font-medium">Authorization Code</span></div>
          <div><span className="text-muted-foreground">Session:</span><span className="ml-1 font-medium">JWT · 8h</span></div>
          <div><span className="text-muted-foreground">Provider:</span><span className="ml-1 font-medium">NextAuth v5</span></div>
        </div>
        <div className="text-xs text-muted-foreground">
          User profile is normalized to the common <code className="font-mono bg-muted px-1 rounded">UnifiedAuthUser</code> format after callback.
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex gap-2 rounded-lg bg-destructive/10 border border-destructive/20 p-3">
          <AlertCircle className="size-4 text-destructive shrink-0 mt-0.5" />
          <p className="text-xs text-destructive">{error}</p>
        </div>
      )}

      {/* Login button */}
      <Button
        className="w-full gap-2 h-11"
        variant="outline"
        onClick={handleOktaLogin}
        disabled={isLoading}
      >
        {isLoading ? (
          <><div className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> Redirecting to Okta...</>
        ) : (
          <>
            <svg viewBox="0 0 24 24" className="size-4 fill-current">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm0-14c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6zm0 10c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4z"/>
            </svg>
            Continue with Okta SSO
          </>
        )}
      </Button>
    </div>
  )
}

// ─── AUTH0 TAB ───────────────────────────────────────────────────────────────

function Auth0Tab({ callbackUrl }: { callbackUrl: string }) {
  const [isLoading, setIsLoading] = useState(false)

  const handleAuth0Login = () => {
    setIsLoading(true)
    nextAuthSignIn("auth0", { callbackUrl: callbackUrl || "/" })
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2 rounded-lg border p-3 bg-green-50 border-green-200">
        <CheckCircle2 className="size-4 text-green-600 shrink-0 mt-0.5" />
        <p className="text-xs text-green-800">
          Auth0 is enabled. Use this to authenticate and load Auth0 roles/permissions for RBAC.
        </p>
      </div>

      <div className="rounded-lg border border-border bg-secondary/30 p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-black/10">
            <svg viewBox="0 0 24 24" className="size-5" fill="currentColor">
              <path d="M12 2 2.8 8.6l3.5 10.8h11.4l3.5-10.8L12 2zm0 2.4 6.7 4.8-2.6 8.1H7.9L5.3 9.2 12 4.4z" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold">Auth0</p>
            <p className="text-xs text-muted-foreground">OIDC / OAuth 2.0 · Redirect flow</p>
          </div>
        </div>
        <Separator />
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div><span className="text-muted-foreground">Protocol:</span><span className="ml-1 font-medium">OIDC</span></div>
          <div><span className="text-muted-foreground">Flow:</span><span className="ml-1 font-medium">Authorization Code</span></div>
          <div><span className="text-muted-foreground">Session:</span><span className="ml-1 font-medium">JWT · 8h</span></div>
          <div><span className="text-muted-foreground">Provider:</span><span className="ml-1 font-medium">NextAuth v5</span></div>
        </div>
      </div>

      <Button
        className="w-full gap-2 h-11"
        onClick={handleAuth0Login}
        disabled={isLoading}
      >
        {isLoading ? (
          <><div className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> Redirecting to Auth0...</>
        ) : (
          <>Continue with Auth0</>
        )}
      </Button>
    </div>
  )
}

// ─── PING TAB ────────────────────────────────────────────────────────────────

function PingTab({ callbackUrl }: { callbackUrl: string }) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isPingConfigured = process.env.NEXT_PUBLIC_PING_ENABLED === "true"

  const handlePingLogin = () => {
    setIsLoading(true)
    nextAuthSignIn("ping", { callbackUrl: callbackUrl || "/" })
  }

  return (
    <div className="space-y-4">
      {/* Config status */}
      <div className="flex gap-2 rounded-lg border p-3 bg-green-50 border-green-200">
        <CheckCircle2 className="size-4 text-green-600 shrink-0 mt-0.5" />
        <p className="text-xs text-green-800">
          Ping Identity is configured and live. 6 demo users seeded with ABAC attributes.
        </p>
      </div>

      {/* Provider info */}
      <div className="rounded-lg border border-border bg-secondary/30 p-4 space-y-3">
        <div className="flex items-center gap-3">
          {/* Ping logo */}
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#E3262F]/10">
            <svg viewBox="0 0 24 24" className="size-5" fill="none">
              <circle cx="12" cy="12" r="10" fill="#E3262F" />
              <text x="12" y="16" textAnchor="middle" fontSize="11" fill="white" fontWeight="bold">P</text>
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold">Ping Identity</p>
            <p className="text-xs text-muted-foreground">PingOne / PingFederate · OIDC</p>
          </div>
          <div className="ml-auto">
            <Badge variant="secondary" className="text-xs bg-green-50 text-green-700 border border-green-200">
              Live
            </Badge>
          </div>
        </div>
        <Separator />
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div><span className="text-muted-foreground">Protocol:</span><span className="ml-1 font-medium">OIDC</span></div>
          <div><span className="text-muted-foreground">Flow:</span><span className="ml-1 font-medium">Authorization Code</span></div>
          <div><span className="text-muted-foreground">Status:</span><span className="ml-1 font-medium text-green-600">Active</span></div>
          <div><span className="text-muted-foreground">Provider:</span><span className="ml-1 font-medium">NextAuth v5</span></div>
        </div>
        <div className="text-xs text-muted-foreground">
          Credentials configured. Users seeded with ABAC attributes (roles, salesOrgs, soldTos).
        </div>
      </div>

      {/* Seeded users */}
      <div className="rounded-lg border border-border bg-secondary/20 p-3 space-y-1.5">
        <p className="text-xs font-semibold text-foreground">Seeded demo users</p>
        {[
          { name: "Priya Shah",       email: "priya.shah@acme-demo.com",             roles: "buyer · approver" },
          { name: "Miguel Patel",     email: "miguel.patel@bluerock-demo.com",       roles: "admin · buyer" },
          { name: "Alex Admin",       email: "alex.admin@honeywell-demo.com",        roles: "admin · super_user" },
          { name: "Sam Sales",        email: "sam.sales@ia-demo.com",               roles: "sales_user · buyer" },
          { name: "Victor Viewer",    email: "victor.viewer@pt-demo.com",           roles: "viewer" },
          { name: "Patricia Partner", email: "patricia.partner@partner-demo.com",   roles: "partner · buyer" },
        ].map((u) => (
          <div key={u.email} className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium">{u.name}</span>
            <span className="text-muted-foreground truncate">{u.roles}</span>
          </div>
        ))}
        <p className="text-[10px] text-muted-foreground pt-1">First login will prompt password change (PingOne enforced).</p>
      </div>

      {/* Error */}
      {error && (
        <div className="flex gap-2 rounded-lg bg-destructive/10 border border-destructive/20 p-3">
          <AlertCircle className="size-4 text-destructive shrink-0 mt-0.5" />
          <p className="text-xs text-destructive">{error}</p>
        </div>
      )}

      {/* Login button */}
      <Button
        className="w-full gap-2 h-11"
        onClick={handlePingLogin}
        disabled={isLoading}
      >
        {isLoading ? (
          <><div className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> Redirecting to Ping...</>
        ) : (
          <>
            <svg viewBox="0 0 24 24" className="size-4" fill="none">
              <circle cx="12" cy="12" r="10" fill="#E3262F" />
              <text x="12" y="16" textAnchor="middle" fontSize="11" fill="white" fontWeight="bold">P</text>
            </svg>
            Continue with Ping Identity
          </>
        )}
      </Button>
    </div>
  )
}

// ─── MAIN FORM ───────────────────────────────────────────────────────────────

function LoginForm() {
  const searchParams = useSearchParams()
  const callbackUrl = searchParams.get("callbackUrl") ?? "/"
  const authError = searchParams.get("error")

  return (
    <div className="w-full max-w-lg space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
          <Shield className="size-7" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Unified Commerce IAM</h1>
        <p className="text-sm text-muted-foreground">
          Choose your authentication provider to access the platform.
        </p>
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <Badge variant="secondary" className="text-xs gap-1">RBAC</Badge>
          <Badge variant="secondary" className="text-xs gap-1">ABAC</Badge>
          <Badge variant="secondary" className="text-xs gap-1">ReBAC</Badge>
          <Badge variant="secondary" className="text-xs gap-1">FGAC</Badge>
          <Badge variant="secondary" className="text-xs gap-1">Zanzibar</Badge>
        </div>
      </div>

      {/* Auth error from NextAuth */}
      {authError && (
        <div className="flex gap-2 rounded-lg bg-destructive/10 border border-destructive/20 p-3">
          <AlertCircle className="size-4 text-destructive shrink-0 mt-0.5" />
          <p className="text-sm text-destructive">
            {authError === "OAuthCallback"
              ? "Authentication failed. Please try again."
              : authError === "Configuration"
              ? "Auth provider is not properly configured."
              : authError}
          </p>
        </div>
      )}

      {/* Provider tabs */}
      <Card className="shadow-sm">
        <CardContent className="pt-6">
          <Tabs defaultValue="auth0">
            <TabsList className="w-full grid grid-cols-4 mb-6">
              <TabsTrigger value="demo" className="gap-1.5 text-xs">
                <Zap className="size-3.5" /> Demo
              </TabsTrigger>
              <TabsTrigger value="auth0" className="gap-1.5 text-xs">
                <Lock className="size-3.5" /> Auth0
              </TabsTrigger>
              <TabsTrigger value="okta" className="gap-1.5 text-xs">
                <Building2 className="size-3.5" /> Okta
              </TabsTrigger>
              <TabsTrigger value="ping" className="gap-1.5 text-xs">
                <Lock className="size-3.5" /> Ping
              </TabsTrigger>
            </TabsList>

            <TabsContent value="demo">
              <DemoTab callbackUrl={callbackUrl} />
            </TabsContent>

            <TabsContent value="auth0">
              <Auth0Tab callbackUrl={callbackUrl} />
            </TabsContent>

            <TabsContent value="okta">
              <OktaTab callbackUrl={callbackUrl} />
            </TabsContent>

            <TabsContent value="ping">
              <PingTab callbackUrl={callbackUrl} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Footer */}
      <div className="text-center space-y-2">
        <p className="text-xs text-muted-foreground">
          Need access?{" "}
          <Link href="/admin" className="text-primary hover:underline">
            Contact your administrator
          </Link>
        </p>
        <p className="text-[10px] text-muted-foreground">
          Honeywell Unified Commerce · IAM/FGAC Demo Platform
        </p>
      </div>
    </div>
  )
}

// ─── FALLBACK ────────────────────────────────────────────────────────────────

function LoginFormFallback() {
  return (
    <div className="w-full max-w-lg space-y-6">
      <div className="text-center space-y-2">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <Shield className="size-7" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Unified Commerce IAM</h1>
      </div>
      <Card>
        <CardContent className="flex items-center justify-center py-16">
          <div className="flex flex-col items-center gap-3">
            <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <p className="text-sm text-muted-foreground">Loading...</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ─── PAGE ─────────────────────────────────────────────────────────────────────

export default function LoginPage() {
  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <Suspense fallback={<LoginFormFallback />}>
        <LoginForm />
      </Suspense>
    </div>
  )
}
