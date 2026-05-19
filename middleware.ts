import { NextResponse, type NextRequest } from "next/server"
import NextAuth from "next-auth"
import { authConfig } from "@/lib/auth/auth.config"
import { DEMO_SESSION_COOKIE } from "@/lib/auth/providers/types"

// Edge-safe NextAuth instance — uses only authConfig (no Supabase / Node.js APIs)
const { auth } = NextAuth(authConfig)

// Routes that require authentication
const protectedRoutes = [
  "/admin",
  "/orders",
  "/quotes",
  "/cart",
  "/checkout",
  "/account",
  "/products",
  "/quick-add",
]

// Routes that require admin role
const adminRoutes = ["/admin"]

// Public routes that don't require auth
const publicRoutes = [
  "/",
  "/architecture",
  "/roadmap",
  "/comparison",
  "/portal",
  "/auth",
  "/api/auth",
]

export default auth((req: NextRequest & { auth?: unknown }) => {
  const { pathname } = req.nextUrl

  // Check NextAuth session (Okta / Ping)
  const isNextAuthLoggedIn = !!(req as { auth?: unknown }).auth

  // Check demo session cookie (set by demoProvider.login())
  const demoCookie = req.cookies.get(DEMO_SESSION_COOKIE)
  let isDemoLoggedIn = false
  if (demoCookie?.value) {
    try {
      const decoded = JSON.parse(decodeURIComponent(demoCookie.value))
      // Cookie is valid if it has a userId and provider="demo"
      isDemoLoggedIn = !!decoded?.userId && decoded?.provider === "demo"
    } catch {
      isDemoLoggedIn = false
    }
  }

  const isLoggedIn = isNextAuthLoggedIn || isDemoLoggedIn

  // Check route types
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route))
  const isAdminRoute = adminRoutes.some(route => pathname.startsWith(route))
  const isPublicRoute = publicRoutes.some(route =>
    pathname === route || pathname.startsWith(`${route}/`)
  )
  const isApiRoute = pathname.startsWith("/api")

  // Allow public routes and API routes
  if (isPublicRoute || (isApiRoute && !pathname.startsWith("/api/admin"))) {
    return NextResponse.next()
  }

  // Protected routes require authentication
  if (isProtectedRoute && !isLoggedIn) {
    const loginUrl = new URL("/auth/login", req.url)
    loginUrl.searchParams.set("callbackUrl", pathname)
    return NextResponse.redirect(loginUrl)
  }

  // Admin routes require authentication (role check is done in the page)
  if (isAdminRoute && !isLoggedIn) {
    const loginUrl = new URL("/auth/login", req.url)
    loginUrl.searchParams.set("callbackUrl", pathname)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
})

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}
