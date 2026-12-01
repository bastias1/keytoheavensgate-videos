import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin, username } from "better-auth/plugins";
import { db } from "@/db";
import * as schema from "@/db/schema";

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  // Accounts are created only by an Admin; nobody can sign up.
  emailAndPassword: { enabled: true, disableSignUp: true },
  // Session read from a signed cookie instead of the database on each request; a removed User or changed role takes up to 5 minutes to apply.
  session: { cookieCache: { enabled: true, maxAge: 5 * 60 } },
  plugins: [username(), admin(), nextCookies()],
});

// shortcut: Better Auth requires an email, so Users get a placeholder on the reserved .invalid TLD; replace if email login is ever added.
export const placeholderEmail = (name: string) => `${name.toLowerCase()}@users.heavensgate.invalid`;
