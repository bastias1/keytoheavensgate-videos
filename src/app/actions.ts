"use server";

import { APIError } from "better-auth/api";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { videosChanged } from "@/app/videos-changed";
import { type Admin, AdminRefused, adminFrom, createUser, removeUser, setNewPassword } from "@/lib/admin";
import { auth } from "@/lib/auth";
import { r2 } from "@/lib/r2";
import { getSession, requireSession } from "@/lib/session";
import { confirmUpload, deleteVideo, startUpload, type Upload, VideoRefused } from "@/lib/videos";

export async function login(_prev: string | null, form: FormData) {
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
    if (e instanceof APIError) return "Wrong username or password.";
    throw e;
  }
  redirect("/");
}

type Refusable<T> = ({ ok: true } & T) | { ok: false; error: string };

async function refusable<T>(run: () => Promise<T>): Promise<Refusable<T>> {
  try {
    return { ok: true, ...(await run()) };
  } catch (e) {
    if (e instanceof VideoRefused) return { ok: false, error: e.message };
    throw e;
  }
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

export async function deleteVideoAction(id: string) {
  const { user } = await requireSession();
  const result = await refusable(async () => {
    await deleteVideo(r2, user, id);
    return {};
  });
  videosChanged();
  return result;
}

export async function changePassword(_prev: { ok: boolean; message: string } | null, form: FormData) {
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
      return { ok: false, message: e.body?.code === "INVALID_PASSWORD" ? "Current password is wrong." : e.message };
    }
    throw e;
  }
  return { ok: true, message: "Password changed." };
}

type AdminResult = { ok: boolean; message: string } | null;

/** This request's Admin; a non-Admin gets AdminRefused rather than a redirect. */
const currentAdmin = async () => adminFrom(await getSession(), await headers());

/** Runs an admin rule as this request's Admin. */
async function asAdmin(run: (admin: Admin) => Promise<unknown>, done: string): Promise<AdminResult> {
  try {
    await run(await currentAdmin());
  } catch (e) {
    if (e instanceof AdminRefused) return { ok: false, message: e.message };
    throw e;
  }
  revalidatePath("/admin", "layout");
  return { ok: true, message: done };
}

export async function createUserAction(_prev: AdminResult, form: FormData) {
  const username = String(form.get("username") ?? "");
  return asAdmin((admin) => createUser(admin, username, String(form.get("password") ?? "")), `Created ${username.trim()}.`);
}

/** The generated password goes back only in this response; it is never stored or logged. */
export async function setNewPasswordAction(userId: string): Promise<{ ok: true; password: string } | { ok: false; message: string }> {
  try {
    return { ok: true, password: await setNewPassword(await currentAdmin(), userId) };
  } catch (e) {
    if (e instanceof AdminRefused) return { ok: false, message: e.message };
    throw e;
  }
}

export async function removeUserAction(userId: string) {
  return asAdmin((admin) => removeUser(admin, r2, userId), "User removed.");
}

export async function logout() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}
