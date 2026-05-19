import type { Customer } from "@/lib/types"

export interface DemoUser {
  email: string
  password: string
  name: string
  customer: Customer
}

/**
 * All test users share this password for simplicity.
 * Each user has a different sales org entitlement so the
 * product catalog and UI change depending on who logs in.
 */
export const DEMO_PASSWORD = "Demo@1234"

export const demoUsers: DemoUser[] = [
  // ── User 1: Enterprise buyer — sees IA01, BA01, PT01 ──────────────────
  {
    email: "priya.shah@acme.com",
    password: DEMO_PASSWORD,
    name: "Priya Shah",
    customer: {
      id: "CUST-1",
      name: "Priya Shah",
      email: "priya.shah@acme.com",
      company: "ACME Industries Holdings",
      persona: "Buyer",
      soldTos: [
        {
          id: "ST-1001",
          name: "ACME Industries - Enterprise Account",
          salesOrgs: ["IA01", "BA01", "PT01"],
          defaultSalesOrg: "IA01",
          paymentTerms: "Net 60",
          shipTos: [
            {
              id: "SH-1001-A",
              name: "ACME HQ - Central Receiving",
              line1: "200 Industrial Way",
              city: "Charlotte",
              state: "NC",
              country: "USA",
              postal: "28202",
            },
            {
              id: "SH-1001-B",
              name: "ACME West Campus",
              line1: "880 Tech Park Dr",
              city: "San Jose",
              state: "CA",
              country: "USA",
              postal: "95110",
            },
          ],
        },
      ],
    },
  },

  // ── User 2: IA-only buyer — sees only IA01 products ──────────────────
  {
    email: "john.smith@ia-corp.com",
    password: DEMO_PASSWORD,
    name: "John Smith",
    customer: {
      id: "CUST-2",
      name: "John Smith",
      email: "john.smith@ia-corp.com",
      company: "Industrial Automation Corp",
      persona: "Buyer",
      soldTos: [
        {
          id: "ST-2001",
          name: "IA Corp - North America",
          salesOrgs: ["IA01"],
          defaultSalesOrg: "IA01",
          paymentTerms: "Net 30",
          shipTos: [
            {
              id: "SH-2001-A",
              name: "IA Corp - Main Plant",
              line1: "500 Factory Rd",
              city: "Houston",
              state: "TX",
              country: "USA",
              postal: "77001",
            },
          ],
        },
      ],
    },
  },

  // ── User 3: BA-only buyer — sees only BA01 products ──────────────────
  {
    email: "alice.brown@smartbuildings.com",
    password: DEMO_PASSWORD,
    name: "Alice Brown",
    customer: {
      id: "CUST-3",
      name: "Alice Brown",
      email: "alice.brown@smartbuildings.com",
      company: "SmartBuildings Inc",
      persona: "Buyer",
      soldTos: [
        {
          id: "ST-3001",
          name: "SmartBuildings - North America",
          salesOrgs: ["BA01"],
          defaultSalesOrg: "BA01",
          paymentTerms: "Net 30",
          shipTos: [
            {
              id: "SH-3001-A",
              name: "SmartBuildings HQ",
              line1: "100 Smart Ave",
              city: "Chicago",
              state: "IL",
              country: "USA",
              postal: "60601",
            },
          ],
        },
      ],
    },
  },

  // ── User 4: PT-only buyer — sees only PT01 products ──────────────────
  {
    email: "robert.jones@petrotech.com",
    password: DEMO_PASSWORD,
    name: "Robert Jones",
    customer: {
      id: "CUST-4",
      name: "Robert Jones",
      email: "robert.jones@petrotech.com",
      company: "PetroTech Ltd",
      persona: "Buyer",
      soldTos: [
        {
          id: "ST-4001",
          name: "PetroTech - Americas",
          salesOrgs: ["PT01"],
          defaultSalesOrg: "PT01",
          paymentTerms: "Net 45",
          shipTos: [
            {
              id: "SH-4001-A",
              name: "PetroTech Refinery",
              line1: "2000 Refinery Blvd",
              city: "Baton Rouge",
              state: "LA",
              country: "USA",
              postal: "70801",
            },
          ],
        },
      ],
    },
  },

  // ── User 5: EMEA buyer — sees IA02 + BA02 products ───────────────────
  {
    email: "emma.williams@emea-ind.com",
    password: DEMO_PASSWORD,
    name: "Emma Williams",
    customer: {
      id: "CUST-5",
      name: "Emma Williams",
      email: "emma.williams@emea-ind.com",
      company: "EMEA Industrial Group",
      persona: "Buyer",
      soldTos: [
        {
          id: "ST-5001",
          name: "EMEA Industrial - Europe",
          salesOrgs: ["IA02", "BA02"],
          defaultSalesOrg: "IA02",
          paymentTerms: "Net 30",
          shipTos: [
            {
              id: "SH-5001-A",
              name: "EMEA HQ - Frankfurt",
              line1: "Industriestraße 1",
              city: "Frankfurt",
              state: "HE",
              country: "Germany",
              postal: "60329",
            },
          ],
        },
      ],
    },
  },

  // ── User 7: India buyer — sees IA03 (prices in INR) ───────────────────
  {
    email: "arjun.sharma@india-auto.in",
    password: DEMO_PASSWORD,
    name: "Arjun Sharma",
    customer: {
      id: "CUST-7",
      name: "Arjun Sharma",
      email: "arjun.sharma@india-auto.in",
      company: "India Automation Pvt Ltd",
      persona: "Buyer",
      soldTos: [
        {
          id: "ST-7001",
          name: "India Automation - Mumbai",
          salesOrgs: ["IA03"],
          defaultSalesOrg: "IA03",
          paymentTerms: "Net 30",
          shipTos: [
            {
              id: "SH-7001-A",
              name: "India Automation - BKC Office",
              line1: "Unit 4B, Bandra Kurla Complex",
              city: "Mumbai",
              state: "MH",
              country: "India",
              postal: "400051",
            },
          ],
        },
      ],
    },
  },

  // ── User 6: Admin / Approver — sees all orgs ─────────────────────────
  {
    email: "admin@honeywell.com",
    password: DEMO_PASSWORD,
    name: "Admin User",
    customer: {
      id: "CUST-6",
      name: "Admin User",
      email: "admin@honeywell.com",
      company: "Honeywell",
      persona: "Admin",
      soldTos: [
        {
          id: "ST-6001",
          name: "Honeywell - Global",
          salesOrgs: ["IA01", "IA02", "IA03", "BA01", "BA02", "PT01", "PT02"],
          defaultSalesOrg: "IA01",
          paymentTerms: "Net 30",
          shipTos: [
            {
              id: "SH-6001-A",
              name: "Honeywell HQ",
              line1: "855 S Mint St",
              city: "Charlotte",
              state: "NC",
              country: "USA",
              postal: "28202",
            },
          ],
        },
      ],
    },
  },
]

export function getDemoUser(email: string): DemoUser | undefined {
  return demoUsers.find((u) => u.email.toLowerCase() === email.toLowerCase())
}

export function getCustomerByEmail(email: string): Customer | null {
  return getDemoUser(email)?.customer ?? null
}
