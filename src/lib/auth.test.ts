import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, expect, test } from "vitest";
import { db } from "@/db";
import { auth, placeholderEmail } from "@/lib/auth";

beforeAll(async () => {
  await migrate(db as Parameters<typeof migrate>[0], { migrationsFolder: "drizzle" });
});

test("nobody can sign up", async () => {
  await expect(
    auth.api.signUpEmail({ body: { email: "eve@example.com", password: "password123", name: "eve", username: "eve" } }),
  ).rejects.toThrow();
  await expect(auth.api.signInUsername({ body: { username: "eve", password: "password123" } })).rejects.toThrow();
});

test("a User created by an Admin logs in by username, and a wrong password is refused", async () => {
  await auth.api.createUser({
    body: { email: placeholderEmail("Ayrton"), password: "correct horse", name: "Ayrton", data: { username: "Ayrton" } },
  });

  const session = await auth.api.signInUsername({ body: { username: "ayrton", password: "correct horse" } });
  expect(session?.user.username).toBe("ayrton");

  await expect(auth.api.signInUsername({ body: { username: "ayrton", password: "wrong" } })).rejects.toThrow();
});

test("a User changes their password only with the current one, then logs in with the new one", async () => {
  await auth.api.createUser({
    body: { email: placeholderEmail("bea"), password: "given by admin", name: "bea", data: { username: "bea" } },
  });
  const signIn = await auth.api.signInUsername({
    body: { username: "bea", password: "given by admin" },
    returnHeaders: true,
  });
  const headers = new Headers({ cookie: signIn.headers.get("set-cookie") ?? "" });

  await expect(
    auth.api.changePassword({ body: { currentPassword: "wrong", newPassword: "my own secret" }, headers }),
  ).rejects.toThrow();

  await auth.api.changePassword({ body: { currentPassword: "given by admin", newPassword: "my own secret" }, headers });

  await expect(auth.api.signInUsername({ body: { username: "bea", password: "given by admin" } })).rejects.toThrow();
  const session = await auth.api.signInUsername({ body: { username: "bea", password: "my own secret" } });
  expect(session?.user.username).toBe("bea");
});

test("a remembered session lasts 400 days, Chrome's cap on cookie lifetimes", () => {
  expect(auth.options.session?.expiresIn).toBe(400 * 24 * 60 * 60);
});
