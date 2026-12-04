import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { adminFrom } from "@/lib/admin";
import { auth, isAdmin } from "@/lib/auth";

// Cached per request, so the page and the nav share one lookup.
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

/** The request's Admin: no session goes to /login, anyone else to /. Shares the cached session lookup. */
export async function requireAdmin() {
  const session = await requireSession();
  if (!isAdmin(session.user)) redirect("/");
  return adminFrom(session, await headers());
}
