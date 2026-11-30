import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import * as schema from "./schema";

// Neon everywhere (use a Neon dev branch locally); a throwaway in-memory PGlite under tests.
export const db =
  process.env.NODE_ENV === "test"
    ? drizzlePglite({ schema })
    : drizzleNeon({ connection: process.env.DATABASE_URL!, schema });
