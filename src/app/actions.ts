"use server";

import { APIError } from "better-auth/api";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { videosChanged } from "@/app/videos-changed";
import { type Admin, adminFrom, createUser, removeUser, setNewPassword } from "@/lib/admin";
import { auth } from "@/lib/auth";
import { r2 } from "@/lib/r2";
import { refusable, type Result } from "@/lib/refused";
import { getSession, requireSession } from "@/lib/session";
import { cancelUpload, confirmUpload, deleteVideo, startUpload, type Upload } from "@/lib/videos";

export async function login(_prev: Result | null, form: FormData): Promise<Result> {
  try {
    await auth.api.signInUsername({
      body: {
        username: String(form.get("username") ?? ""),
        password: String(form.get("password") ?? ""),
        // Unchecked: Better Auth's browser-session cookie and a 1-day session that isn't extended.
        rememberMe: form.has("rememberMe"),
      },
      headers: await headers(),
    });
  } catch (e) {
    // Same message for unknown usernames and wrong passwords, so accounts can't be probed.
    if (e instanceof APIError) return { ok: false, error: "Wrong username or password." };
    throw e;
  }
  redirect("/");
}

export async function startVideoUpload(upload: Upload) {
  await requireSession();
  return refusable(() => startUpload(r2, upload));
}

export async function confirmVideoUpload(id: string, upload: Upload) {
  const { user } = await requireSession();
  const result = await refusable(async () => ({ id: (await confirmUpload(r2, user.id, id, upload)).id }));
  videosChanged();
  return result;
}

/** Cleans up after an upload that failed or was cancelled before it was confirmed. */
export async function cancelVideoUpload(id: string) {
  await requireSession();
  return refusable(async () => {
    await cancelUpload(r2, id);
    return {};
  });
}

export async function deleteVideoAction(id: string) {
  const { user } = await requireSession();
  const result = await refusable(async () => {
    await deleteVideo(r2, user, id);
    return {};
  });
  videosChanged();
  return result;
}

export async function changePassword(_prev: Result | null, form: FormData): Promise<Result> {
  await requireSession();
  try {
    await auth.api.changePassword({
      body: {
        currentPassword: String(form.get("currentPassword") ?? ""),
        newPassword: String(form.get("newPassword") ?? ""),
      },
      headers: await headers(),
    });
  } catch (e) {
    if (e instanceof APIError) {
      return { ok: false, error: e.body?.code === "INVALID_PASSWORD" ? "Current password is wrong." : e.message };
    }
    throw e;
  }
  return { ok: true };
}

/** This request's Admin; a non-Admin is refused rather than redirected. */
const currentAdmin = async () => adminFrom(await getSession(), await headers());

/** Runs an admin rule that changes Users as this request's Admin, then refreshes the Admin's tabs. */
async function changingUsers<T extends object>(run: (admin: Admin) => Promise<T>) {
  const result = await refusable(async () => run(await currentAdmin()));
  if (result.ok) revalidatePath("/admin", "layout");
  return result;
}

export async function createUserAction(form: FormData) {
  const username = String(form.get("username") ?? "");
  return changingUsers(async (admin) => {
    await createUser(admin, username, String(form.get("password") ?? ""));
    return { username: username.trim() };
  });
}

/** The generated password goes back only in this response; it is never stored or logged. */
export async function setNewPasswordAction(userId: string) {
  return refusable(async () => ({ password: await setNewPassword(await currentAdmin(), userId) }));
}

export async function removeUserAction(userId: string) {
  return changingUsers(async (admin) => {
    await removeUser(admin, r2, userId);
    return {};
  });
}

export async function logout() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}
