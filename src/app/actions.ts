"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export async function login(_prev: string | null, form: FormData) {
  try {
    await auth.api.signInUsername({
      body: { username: String(form.get("username") ?? ""), password: String(form.get("password") ?? "") },
      headers: await headers(),
    });
  } catch (e) {
    // Same message for unknown usernames and wrong passwords, so accounts can't be probed.
    if (e instanceof APIError) return "Wrong username or password.";
    throw e;
  }
  redirect("/");
}

export async function logout() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}
