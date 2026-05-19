/**
 * ─────────────────────────────────────────────────────────────────────────────
 * SEED PING USERS SCRIPT
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Creates the 6 demo users in your PingOne environment with custom attributes
 * (roles, salesOrgs, soldTos, persona, spendLimit, customerId).
 *
 * PREREQUISITES — run once before this script:
 *   1. In PingOne Admin Console → Identities → Schema:
 *      Add these custom attributes (all multi-valued strings unless noted):
 *        p1_roles        (String, multi-value)
 *        p1_salesOrgs    (String, multi-value)
 *        p1_soldTos      (String, multi-value)
 *        p1_persona      (String, single-value)
 *        p1_spendLimit   (Number, single-value)
 *        p1_department   (String, single-value)
 *        p1_organization (String, single-value)
 *        p1_customerId   (String, single-value)
 *
 *   2. In PingOne Admin Console → Applications → Your OIDC App → Attribute Mappings:
 *      Map each p1_* schema attr to an OIDC claim of the SAME name.
 *      e.g.  p1_roles  →  User Attribute: p1_roles
 *
 *   3. In PingOne Admin Console → Applications → Add Application:
 *      Create a "Worker" application (not OIDC web).
 *      Assign it the "Identity Data Admin" role.
 *      Copy its Client ID + Secret into .env.local as:
 *        PING_WORKER_CLIENT_ID=<worker-app-client-id>
 *        PING_WORKER_CLIENT_SECRET=<worker-app-client-secret>
 *
 * USAGE:
 *   pnpm tsx scripts/seed-ping-users.ts
 *   # or dry-run (no API calls):
 *   DRY_RUN=true pnpm tsx scripts/seed-ping-users.ts
 *
 * ─────────────────────────────────────────────────────────────────────────────
 */

import * as dotenv from "dotenv"
import * as path from "path"
import * as fs from "fs"

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") })

/* ── Config ──────────────────────────────────────────────────────────────── */

const ENV_ID            = extractEnvId(process.env.PING_ISSUER ?? "")
const WORKER_CLIENT_ID  = process.env.PING_WORKER_CLIENT_ID ?? ""
const WORKER_SECRET     = process.env.PING_WORKER_CLIENT_SECRET ?? ""
const DRY_RUN           = process.env.DRY_RUN === "true"
const POPULATION_ID     = process.env.PING_POPULATION_ID ?? ""   // leave empty for default

const API_BASE = `https://api.pingone.com/v1/environments/${ENV_ID}`
const AUTH_URL = `https://auth.pingone.com/${ENV_ID}/as/token`

/* ── Demo users definition ───────────────────────────────────────────────── */

interface PingUserDef {
  username: string
  email: string
  firstName: string
  lastName: string
  password: string         // temporary — user will be prompted to change on first login
  customAttrs: {
    "p1-roles": string[]
    "p1-salesOrgs": string[]
    "p1-soldTos": string[]
    "p1-persona": string
    "p1-spendLimit": number
    "p1-department": string
    "p1-organization": string
    "p1-customerId": string
  }
}

const PING_DEMO_USERS: PingUserDef[] = [
  {
    username: "priya.shah",
    email: "priya.shah@acme-demo.com",
    firstName: "Priya",
    lastName: "Shah",
    password: "Demo@PriyaShah1!",
    customAttrs: {
      "p1-roles":        ["buyer", "approver"],
      "p1-salesOrgs":    ["IA01", "BA01", "PT02", "IA02", "BA02", "PT01"],
      "p1-soldTos":      ["ST-1001", "ST-1002", "ST-1003", "ST-1004", "ST-1005", "ST-1006"],
      "p1-persona":      "buyer",
      "p1-spendLimit":   100000,
      "p1-department":   "Procurement",
      "p1-organization": "ACME Industries",
      "p1-customerId":   "CUST-1",
    },
  },
  {
    username: "miguel.patel",
    email: "miguel.patel@bluerock-demo.com",
    firstName: "Miguel",
    lastName: "Patel",
    password: "Demo@MiguelPatel1!",
    customAttrs: {
      "p1-roles":        ["admin", "buyer"],
      "p1-salesOrgs":    ["BA01", "BA02"],
      "p1-soldTos":      ["ST-2001", "ST-2002"],
      "p1-persona":      "admin",
      "p1-spendLimit":   500000,
      "p1-department":   "IT / Digital Commerce",
      "p1-organization": "BlueRock Holdings",
      "p1-customerId":   "CUST-2",
    },
  },
  {
    username: "alex.admin",
    email: "alex.admin@honeywell-demo.com",
    firstName: "Alex",
    lastName: "Admin",
    password: "Demo@AlexAdmin1!",
    customAttrs: {
      "p1-roles":        ["admin", "super_user"],
      "p1-salesOrgs":    ["IA01", "BA01", "PT02", "IA02", "BA02", "PT01"],
      "p1-soldTos":      ["ST-9001", "ST-9002", "ST-9003"],
      "p1-persona":      "admin",
      "p1-spendLimit":   9999999,
      "p1-department":   "IT / Platform",
      "p1-organization": "Honeywell Internal",
      "p1-customerId":   "CUST-3",
    },
  },
  {
    username: "sam.sales",
    email: "sam.sales@ia-demo.com",
    firstName: "Sam",
    lastName: "Sales",
    password: "Demo@SamSales1!",
    customAttrs: {
      "p1-roles":        ["sales_user", "buyer"],
      "p1-salesOrgs":    ["IA01"],
      "p1-soldTos":      ["ST-1001", "ST-1003"],
      "p1-persona":      "sales_user",
      "p1-spendLimit":   50000,
      "p1-department":   "Sales",
      "p1-organization": "IA Division",
      "p1-customerId":   "CUST-4",
    },
  },
  {
    username: "victor.viewer",
    email: "victor.viewer@pt-demo.com",
    firstName: "Victor",
    lastName: "Viewer",
    password: "Demo@VictorViewer1!",
    customAttrs: {
      "p1-roles":        ["viewer"],
      "p1-salesOrgs":    ["PT02"],
      "p1-soldTos":      ["ST-1006"],
      "p1-persona":      "viewer",
      "p1-spendLimit":   0,
      "p1-department":   "Operations",
      "p1-organization": "PT Singapore",
      "p1-customerId":   "CUST-5",
    },
  },
  {
    username: "patricia.partner",
    email: "patricia.partner@partner-demo.com",
    firstName: "Patricia",
    lastName: "Partner",
    password: "Demo@Patricia1!",
    customAttrs: {
      "p1-roles":        ["external_partner", "buyer"],
      "p1-salesOrgs":    ["BA01"],
      "p1-soldTos":      ["ST-6001"],
      "p1-persona":      "external_partner",
      "p1-spendLimit":   25000,
      "p1-department":   "Partnerships",
      "p1-organization": "Partner Corp",
      "p1-customerId":   "CUST-6",
    },
  },
]

/* ── Helpers ─────────────────────────────────────────────────────────────── */

function extractEnvId(issuer: string): string {
  // https://auth.pingone.com/{envId}/as  →  envId
  const match = issuer.match(/pingone\.com\/([^/]+)\/as/)
  if (!match) throw new Error(`Cannot extract env ID from PING_ISSUER: "${issuer}"`)
  return match[1]
}

async function getWorkerToken(): Promise<string> {
  // PingOne Worker apps require HTTP Basic Auth — credentials must be in the
  // Authorization header, NOT in the request body.
  const credentials = Buffer.from(`${WORKER_CLIENT_ID}:${WORKER_SECRET}`).toString("base64")
  const body = new URLSearchParams({ grant_type: "client_credentials" })
  const res = await fetch(AUTH_URL, {
    method:  "POST",
    headers: {
      "Content-Type":  "application/x-www-form-urlencoded",
      "Authorization": `Basic ${credentials}`,
    },
    body: body.toString(),
  })
  if (!res.ok) {
    const txt = await res.text()
    throw new Error(`Failed to get worker token: ${res.status} ${txt}`)
  }
  const data = (await res.json()) as { access_token: string }
  return data.access_token
}

async function getDefaultPopulationId(token: string): Promise<string> {
  if (POPULATION_ID) return POPULATION_ID
  const res = await fetch(`${API_BASE}/populations`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = (await res.json()) as { _embedded: { populations: Array<{ id: string; name: string; default?: boolean }> } }
  const populations = data._embedded?.populations ?? []
  const def = populations.find((p) => p.default) ?? populations[0]
  if (!def) throw new Error("No populations found in PingOne environment")
  console.log(`  Using population: "${def.name}" (${def.id})`)
  return def.id
}

async function listExistingUsers(token: string): Promise<Map<string, string>> {
  const map = new Map<string, string>() // email → userId
  const res = await fetch(`${API_BASE}/users?limit=100`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = (await res.json()) as { _embedded?: { users?: Array<{ id: string; email: string }> } }
  for (const u of data._embedded?.users ?? []) {
    if (u.email) map.set(u.email, u.id)
  }
  return map
}

async function createUser(
  token: string,
  populationId: string,
  user: PingUserDef,
): Promise<{ id: string; created: boolean }> {
  const body = {
    username:   user.username,
    email:      user.email,
    name: {
      given:  user.firstName,
      family: user.lastName,
      formatted: `${user.firstName} ${user.lastName}`,
    },
    population: { id: populationId },
    password: {
      value:     user.password,
      forceChange: false,  // demo users — keep password as-is so OIDC login works
    },
    // Custom schema attributes
    ...user.customAttrs,
  }

  const res = await fetch(`${API_BASE}/users`, {
    method:  "POST",
    headers: {
      Authorization:  `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  })

  if (res.status === 201) {
    const data = (await res.json()) as { id: string }
    return { id: data.id, created: true }
  }

  // 409 = user already exists
  if (res.status === 409) {
    return { id: "", created: false }
  }

  const txt = await res.text()
  throw new Error(`Failed to create user ${user.email}: ${res.status} ${txt}`)
}

async function updateUserAttributes(
  token: string,
  userId: string,
  user: PingUserDef,
): Promise<void> {
  // Update custom attributes
  const res = await fetch(`${API_BASE}/users/${userId}`, {
    method:  "PATCH",
    headers: {
      Authorization:  `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(user.customAttrs),
  })
  if (!res.ok) {
    const txt = await res.text()
    throw new Error(`Failed to update user ${user.email}: ${res.status} ${txt}`)
  }

  // Reset password with forceChange: false so users can login via OIDC immediately
  const pwRes = await fetch(`${API_BASE}/users/${userId}/password`, {
    method:  "PUT",
    headers: {
      Authorization:  `Bearer ${token}`,
      "Content-Type": "application/vnd.pingidentity.password.reset+json",
    },
    body: JSON.stringify({ newPassword: user.password }),
  })
  if (!pwRes.ok) {
    const txt = await pwRes.text()
    console.warn(`   ⚠️  Password reset failed for ${user.email}: ${pwRes.status} ${txt}`)
  }
}

/* ── Main ────────────────────────────────────────────────────────────────── */

async function main() {
  console.log("\n🏓 PingOne User Seed Script")
  console.log("═".repeat(50))
  console.log(`   Environment ID : ${ENV_ID || "❌ MISSING (check PING_ISSUER)"}`)
  console.log(`   Worker App     : ${WORKER_CLIENT_ID ? "✅ configured" : "❌ MISSING (PING_WORKER_CLIENT_ID)"}`)
  console.log(`   Dry run        : ${DRY_RUN ? "YES — no API calls will be made" : "NO — live API calls"}`)
  console.log()

  if (!ENV_ID) {
    console.error("❌  PING_ISSUER is missing or malformed in .env.local")
    process.exit(1)
  }

  if (!WORKER_CLIENT_ID || !WORKER_SECRET) {
    console.error(
      "❌  PING_WORKER_CLIENT_ID and PING_WORKER_CLIENT_SECRET are required.\n" +
      "    Create a Worker application in PingOne Admin and add them to .env.local:\n" +
      "      PING_WORKER_CLIENT_ID=<id>\n" +
      "      PING_WORKER_CLIENT_SECRET=<secret>\n"
    )
    process.exit(1)
  }

  if (DRY_RUN) {
    console.log("DRY RUN — users that would be created:\n")
    for (const u of PING_DEMO_USERS) {
      console.log(`  👤 ${u.firstName} ${u.lastName} (${u.email})`)
      console.log(`     roles      : ${u.customAttrs["p1-roles"].join(", ")}`)
      console.log(`     salesOrgs  : ${u.customAttrs["p1-salesOrgs"].join(", ")}`)
      console.log(`     soldTos    : ${u.customAttrs["p1-soldTos"].join(", ")}`)
      console.log(`     customerId : ${u.customAttrs["p1-customerId"]}`)
      console.log()
    }
    return
  }

  console.log("🔑 Getting worker access token...")
  const token = await getWorkerToken()
  console.log("   ✅ Token acquired\n")

  console.log("🗂️  Resolving population...")
  const populationId = await getDefaultPopulationId(token)
  console.log()

  console.log("📋 Checking existing users...")
  const existingUsers = await listExistingUsers(token)
  console.log(`   Found ${existingUsers.size} existing users\n`)

  let created = 0, updated = 0, failed = 0

  for (const user of PING_DEMO_USERS) {
    process.stdout.write(`  👤 ${user.firstName} ${user.lastName} (${user.email}) ... `)

    try {
      const existingId = existingUsers.get(user.email)

      if (existingId) {
        // User exists — update custom attributes
        await updateUserAttributes(token, existingId, user)
        console.log("✅ updated attributes")
        updated++
      } else {
        // Create new user
        const result = await createUser(token, populationId, user)
        if (result.created) {
          console.log(`✅ created (id: ${result.id})`)
          created++
        } else {
          // 409 conflict — try to find and update
          console.log("⚠️  conflict — trying PATCH by username...")
          // re-fetch with username filter
          const findRes = await fetch(`${API_BASE}/users?filter=username eq "${user.username}"`, {
            headers: { Authorization: `Bearer ${token}` },
          })
          const findData = (await findRes.json()) as { _embedded?: { users?: Array<{ id: string }> } }
          const found = findData._embedded?.users?.[0]
          if (found) {
            await updateUserAttributes(token, found.id, user)
            console.log(`   ✅ found & updated (id: ${found.id})`)
            updated++
          } else {
            console.log("   ❌ could not find user to update")
            failed++
          }
        }
      }
    } catch (err) {
      console.log(`   ❌ error: ${err instanceof Error ? err.message : String(err)}`)
      failed++
    }
  }

  console.log("\n" + "═".repeat(50))
  console.log(`✅ Created : ${created}`)
  console.log(`🔄 Updated : ${updated}`)
  console.log(`❌ Failed  : ${failed}`)
  console.log()

  if (failed > 0) {
    console.log("Some users failed. Check errors above.")
    process.exit(1)
  }

  console.log("🎉 Done! Users are ready in PingOne.")
  console.log("   Next step: configure OIDC Attribute Mappings in PingOne Admin")
  console.log("   so p1_* attrs are included in the ID token.\n")
}

main().catch((err) => {
  console.error("Fatal:", err)
  process.exit(1)
})
