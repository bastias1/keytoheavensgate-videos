import { APIError } from "better-auth/api";
import { asc, desc, eq, getTableColumns } from "drizzle-orm";
import { db } from "@/db";
import { user, video } from "@/db/schema";
import { auth, placeholderEmail } from "@/lib/auth";
import { fileKey, listVideos, type Storage, thumbnailKey } from "@/lib/videos";

// What only an Admin may do. Every function checks the Admin role from the request's session
// itself; the Better Auth admin endpoints it calls check it again.

/** A refusal by an admin rule whose message is safe to show the Admin. */
export class AdminRefused extends Error {}

async function requireAdmin(headers: Headers) {
  const session = await auth.api.getSession({ headers });
  if (session?.user.role !== "admin") throw new AdminRefused("Admins only.");
  return session.user;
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

export async function createUser(headers: Headers, username: string, password: string) {
  await requireAdmin(headers);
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

export async function setPassword(headers: Headers, userId: string, newPassword: string) {
  await requireAdmin(headers);
  checkPassword(newPassword);
  await refusedAs(() => auth.api.setUserPassword({ body: { userId, newPassword }, headers }));
}

/** Deletes the User's Videos (objects, then records) and then the User. */
export async function removeUser(storage: Storage, headers: Headers, userId: string) {
  const actor = await requireAdmin(headers);
  // Checked before touching storage, since Better Auth only refuses this after we'd have deleted the files.
  if (userId === actor.id) throw new AdminRefused("You can't remove yourself.");
  const ids = (await listVideos(userId)).map((v) => v.id);
  if (ids.length) await storage.remove(ids.flatMap((id) => [fileKey(id), thumbnailKey(id)]));
  // Records right after their files, so a failed account removal can't leave Share Links to deleted files.
  await db.delete(video).where(eq(video.userId, userId));
  await refusedAs(() => auth.api.removeUser({ body: { userId }, headers }));
}

export async function listUsers(headers: Headers) {
  await requireAdmin(headers);
  return db
    .select({ id: user.id, username: user.username, role: user.role, createdAt: user.createdAt })
    .from(user)
    .orderBy(asc(user.createdAt));
}

/** Every Video with its owner's username, newest first. */
export async function listAllVideos(headers: Headers) {
  await requireAdmin(headers);
  return db
    .select({ ...getTableColumns(video), owner: user.username })
    .from(video)
    .innerJoin(user, eq(video.userId, user.id))
    .orderBy(desc(video.createdAt));
}
