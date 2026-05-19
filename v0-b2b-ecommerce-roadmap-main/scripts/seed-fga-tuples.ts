/**
 * scripts/seed-fga-tuples.ts
 *
 * Seeds the Okta FGA store with all relationship tuples derived from
 * the demo users and product catalogue.
 *
 * Run once after creating your FGA store:
 *   npx tsx scripts/seed-fga-tuples.ts
 *
 * Prerequisites:
 *   1. Create a store in Okta FGA dashboard (or via CLI)
 *   2. Write the authorization model (lib/auth/fga-model.json) to the store
 *   3. Set .env.local variables (see .env.fga.example)
 *   4. Run this script
 *
 * What gets written:
 *   ┌─────────────────────────────────────────────────────────────────┐
 *   │  user:priya.shah@acme.com  member  soldto:ST-1001              │
 *   │  soldto:ST-1001#member     buyer   salesorg:IA01               │
 *   │  soldto:ST-1001#member     buyer   salesorg:BA01               │
 *   │  soldto:ST-1001#member     buyer   salesorg:PT01               │
 *   │  salesorg:IA01             available_in  product:p-ia-01       │
 *   │  ...                                                            │
 *   │  user:admin@honeywell.com  admin   portal:admin                │
 *   └─────────────────────────────────────────────────────────────────┘
 */

import "dotenv/config"
import { OpenFgaClient, CredentialsMethod } from "@openfga/sdk"
import { demoUsers } from "../lib/data/demo-users"
import { products } from "../lib/data/products"
import {
  buildUserTuples,
  buildProductTuples,
  buildAdminTuple,
  type FgaTuple,
} from "../lib/auth/fga"

// ─────────────────────── client setup (same as fga.ts) ───────────────────────

const fga = new OpenFgaClient({
  apiUrl: process.env.FGA_API_URL!,
  storeId: process.env.FGA_STORE_ID!,
  authorizationModelId: process.env.FGA_MODEL_ID,
  credentials: process.env.FGA_CLIENT_ID
    ? {
        method: CredentialsMethod.ClientCredentials,
        config: {
          apiTokenIssuer: process.env.FGA_API_TOKEN_ISSUER!,
          apiAudience: process.env.FGA_API_AUDIENCE!,
          clientId: process.env.FGA_CLIENT_ID!,
          clientSecret: process.env.FGA_CLIENT_SECRET!,
        },
      }
    : undefined,
})

// ────────────────────────── tuple generation ─────────────────────────────────

function buildAllTuples(): FgaTuple[] {
  const tuples: FgaTuple[] = []

  // 1. User → SoldTo membership + SoldTo → SalesOrg entitlements
  for (const user of demoUsers) {
    const soldToSummaries = user.customer.soldTos.map((s) => ({
      id: s.id,
      salesOrgs: s.salesOrgs,
    }))
    tuples.push(...buildUserTuples(user.email, soldToSummaries))

    // 2. Admin portal access
    if (user.customer.persona === "Admin") {
      tuples.push(buildAdminTuple(user.email))
    }
  }

  // 3. Product → SalesOrg availability
  for (const product of products) {
    const salesOrgCodes = product.availability.map((a) => a.salesOrg)
    tuples.push(...buildProductTuples(product.id, salesOrgCodes))
  }

  // Deduplicate (same tuple may appear if multiple soldTos share a salesOrg)
  const seen = new Set<string>()
  return tuples.filter((t) => {
    const key = `${t.user}|${t.relation}|${t.object}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

// ─────────────────────────── write in batches ────────────────────────────────

async function writeTuplesInBatches(tuples: FgaTuple[], batchSize = 100) {
  const asFgaFormat = tuples.map((t) => ({
    user: t.user,
    relation: t.relation,
    object: t.object,
  }))

  for (let i = 0; i < asFgaFormat.length; i += batchSize) {
    const batch = asFgaFormat.slice(i, i + batchSize)
    await fga.writeTuples(batch)
    console.log(`  ✓ Wrote tuples ${i + 1}–${Math.min(i + batchSize, asFgaFormat.length)}`)
  }
}

// ─────────────────────────────── main ───────────────────────────────────────

async function main() {
  console.log("\n🔑 Okta FGA Tuple Seed Script")
  console.log("────────────────────────────────")
  console.log(`  Store  : ${process.env.FGA_STORE_ID}`)
  console.log(`  API    : ${process.env.FGA_API_URL}`)
  console.log(`  Model  : ${process.env.FGA_MODEL_ID ?? "(latest)"}`)
  console.log()

  const tuples = buildAllTuples()
  console.log(`📦 Generated ${tuples.length} tuples from ${demoUsers.length} users and ${products.length} products`)
  console.log()

  // Print a summary table
  const byRelation: Record<string, number> = {}
  for (const t of tuples) {
    byRelation[t.relation] = (byRelation[t.relation] ?? 0) + 1
  }
  console.log("  Relation          Count")
  console.log("  ─────────────────────────")
  for (const [rel, count] of Object.entries(byRelation)) {
    console.log(`  ${rel.padEnd(18)}${count}`)
  }
  console.log()

  console.log("✍️  Writing tuples to store…")
  await writeTuplesInBatches(tuples)

  console.log()
  console.log("✅ Seed complete!\n")
  console.log("Sample checks you can now run in the FGA playground:")
  console.log("  user:priya.shah@acme.com  can_view  product:p-ia-01  → true")
  console.log("  user:john.smith@ia-corp.com  can_view  product:p-ba-01  → false")
  console.log("  user:admin@honeywell.com  can_access  portal:admin  → true")
  console.log("  user:arjun.sharma@india-auto.in  can_view  product:p-ia-01  → true")
  console.log()
}

main().catch((err) => {
  console.error("❌ Seed failed:", err)
  process.exit(1)
})
