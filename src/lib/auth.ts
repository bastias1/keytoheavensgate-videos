import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin, bearer, username } from "better-auth/plugins";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { desktopHandOff } from "@/lib/desktop-hand-off";

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  // Accounts are created only by an Admin; nobody can sign up.
  emailAndPassword: { enabled: true, disableSignUp: true },
  // "Remember me": 400 days, Chrome's cap on cookie lifetimes; the default updateAge (1 day) extends it while it's used.
  session: { expiresIn: 400 * 24 * 60 * 60 },
  // No session cookie cache: the session is read from the database once per request, so a new password,
  // a removed User or a changed role signs them out at once rather than after the cache expires.
  // bearer(): the Desktop App sends its session token as `Authorization: Bearer`, since it has no cookie jar.
  plugins: [username(), admin(), bearer(), desktopHandOff(), nextCookies()],
});

// shortcut: Better Auth requires an email, so Users get a placeholder on the reserved .invalid TLD; replace if email login is ever added.
export const placeholderEmail = (name: string) => `${name.toLowerCase()}@users.heavensgate.invalid`;

export const isAdmin = (user: { role?: string | null }) => user.role === "admin";
