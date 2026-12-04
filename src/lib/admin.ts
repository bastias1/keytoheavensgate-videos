import { randomInt } from "node:crypto";
import { APIError } from "better-auth/api";
import { and, asc, count, desc, eq, getTableColumns, sql } from "drizzle-orm";
import { db } from "@/db";
import { user, video } from "@/db/schema";
import { auth, isAdmin, placeholderEmail } from "@/lib/auth";
import { fileKey, listVideos, type Storage, thumbnailKey } from "@/lib/videos";

// What only an Admin may do. Every function takes an Admin, which only adminFrom makes, so the role is checked
// once per request; the Better Auth admin endpoints the changes call check it again.

/** A refusal by an admin rule whose message is safe to show the Admin. */
export class AdminRefused extends Error {}

declare const checked: unique symbol;
/** An Admin's session user and request headers, which the changes pass on to Better Auth. */
export type Admin = { user: typeof auth.$Infer.Session.user; headers: Headers; readonly [checked]: true };

/** The request's Admin, from its already-read session; refuses anyone else. */
export function adminFrom(session: typeof auth.$Infer.Session | null, headers: Headers): Admin {
  if (!session || !isAdmin(session.user)) throw new AdminRefused("Admins only.");
  return { user: session.user, headers } as Admin;
}

/** Runs a Better Auth call, turning its refusals into AdminRefused. */
async function refusedAs<T>(run: () => Promise<T>, messages: Record<string, string> = {}) {
  try {
    return await run();
  } catch (e) {
    if (e instanceof APIError) throw new AdminRefused(messages[e.body?.code ?? ""] ?? e.message);
    throw e;
  }
}

function checkPassword(password: string) {
  // Better Auth's admin create-user doesn't enforce its minimum length, so enforce it here for both forms.
  if (password.length < 8) throw new AdminRefused("Passwords need at least 8 characters.");
}

export async function createUser({ headers }: Admin, username: string, password: string) {
  username = username.trim();
  if (!username) throw new AdminRefused("Enter a username.");
  checkPassword(password);
  await refusedAs(
    () =>
      auth.api.createUser({
        body: { email: placeholderEmail(username), password, name: username, data: { username } },
        headers,
      }),
    // The email is derived from the username, so a taken email means a taken username.
    { USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "That username is taken." },
  );
}

// No lookalikes (0 O o 1 l I), since the Admin passes the password on by hand.
const PASSWORD_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz";

/** Replaces a User's password with a generated one, signs them out everywhere and returns it. Never log the result. */
export async function setNewPassword({ user: actor, headers }: Admin, userId: string) {
  if (userId === actor.id) throw new AdminRefused("Change your own password in Settings.");
  const newPassword = Array.from({ length: 16 }, () => PASSWORD_ALPHABET[randomInt(PASSWORD_ALPHABET.length)]).join("");
  await refusedAs(() => auth.api.setUserPassword({ body: { userId, newPassword }, headers }));
  await refusedAs(() => auth.api.revokeUserSessions({ body: { userId }, headers }));
  return newPassword;
}

/** Deletes the User's Videos (objects, then records) and then the User. */
export async function removeUser({ user: actor, headers }: Admin, storage: Storage, userId: string) {
  // Checked before touching storage, since Better Auth only refuses this after we'd have deleted the files.
  if (userId === actor.id) throw new AdminRefused("You can't remove yourself.");
  const ids = (await listVideos(userId)).map((v) => v.id);
  if (ids.length) await storage.remove(ids.flatMap((id) => [fileKey(id), thumbnailKey(id)]));
  // Records right after their files, so a failed account removal can't leave Share Links to deleted files.
  await db.delete(video).where(eq(video.userId, userId));
  await refusedAs(() => auth.api.removeUser({ body: { userId }, headers }));
}

/** The 1-based page to show: an unusable one is 1, one past the end is the last. */
function clampPage(page: number, total: number, size: number) {
  const last = Math.max(1, Math.ceil(total / size));
  return Number.isInteger(page) && page >= 1 ? Math.min(page, last) : 1;
}

export const USERS_PER_PAGE = 20;

/** One page of Users, oldest first, each with their Video count. */
export async function listUsers(_admin: Admin, page: number) {
  const total = await db.$count(user);
  page = clampPage(page, total, USERS_PER_PAGE);
  const users = await db
    .select({ id: user.id, username: user.username, role: user.role, createdAt: user.createdAt, videos: count(video.id) })
    .from(user)
    .leftJoin(video, eq(video.userId, user.id))
    .groupBy(user.id)
    .orderBy(asc(user.createdAt), asc(user.id))
    .limit(USERS_PER_PAGE)
    .offset((page - 1) * USERS_PER_PAGE);
  return { users, total, page };
}

export const VIDEOS_PER_PAGE = 10;

/** Filters from the URL, so untrusted: unusable dates are ignored and an unknown zone means UTC. */
export type VideoFilters = { user?: string; from?: string; to?: string; tz?: string; page?: number };

/** A `YYYY-MM-DD` that names a real day, or undefined. */
function day(s?: string) {
  if (!s || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(s)) return undefined;
  const d = new Date(s);
  return !isNaN(d.getTime()) && d.toISOString().startsWith(s) ? s : undefined;
}

/** One page of every User's Videos with their owner's username, newest first, and whether anyone has uploaded at all. */
export async function listAllVideos(_admin: Admin, { user: username, from, to, tz, page = 1 }: VideoFilters) {
  [from, to] = [day(from), day(to)];
  const zone = tz && Intl.supportedValuesOf("timeZone").includes(tz) ? tz : "UTC";
  // createdAt holds UTC wall-clock time, so each day bound goes from the zone's midnight back to UTC.
  const where = and(
    username !== undefined ? eq(user.username, username) : undefined,
    from ? sql`${video.createdAt} >= (${from}::timestamp at time zone ${zone}) at time zone 'UTC'` : undefined,
    to ? sql`${video.createdAt} < ((${to}::date + 1)::timestamp at time zone ${zone}) at time zone 'UTC'` : undefined,
  );
  const [{ total }] = await db.select({ total: count() }).from(video).innerJoin(user, eq(video.userId, user.id)).where(where);
  page = clampPage(page, total, VIDEOS_PER_PAGE);
  const videos = await db
    .select({ ...getTableColumns(video), owner: user.username })
    .from(video)
    .innerJoin(user, eq(video.userId, user.id))
    .where(where)
    .orderBy(desc(video.createdAt), desc(video.id))
    .limit(VIDEOS_PER_PAGE)
    .offset((page - 1) * VIDEOS_PER_PAGE);
  // Only an empty filtered page needs the extra query, to tell "no matches" from "nobody uploaded".
  const anyVideos = total > 0 || (where !== undefined && (await db.select({ id: video.id }).from(video).limit(1)).length > 0);
  return { videos, total, page, anyVideos };
}

/** Every username, for the Videos tab's User filter. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- holding an Admin is the role check
export async function listUsernames(_admin: Admin) {
  const rows = await db.select({ username: user.username }).from(user).orderBy(asc(user.username));
  return rows.flatMap((r) => (r.username ? [r.username] : []));
}
