import { attachDatabasePool } from "@vercel/functions";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { Pool } from "pg";
import * as schema from "./schema";

// Neon's pooled URL via node-postgres, which Neon recommends on Vercel Fluid compute; attachDatabasePool closes idle clients before a function suspends.
function neon() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  attachDatabasePool(pool);
  return drizzlePg({ client: pool, schema });
}

// A throwaway in-memory PGlite under tests.
export const db = process.env.NODE_ENV === "test" ? drizzlePglite({ schema }) : neon();
