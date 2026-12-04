import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, expect, test, vi } from "vitest";
import { db } from "@/db";
import { auth, placeholderEmail } from "@/lib/auth";

beforeAll(async () => {
  await migrate(db as Parameters<typeof migrate>[0], { migrationsFolder: "drizzle" });
});

/** Creates a User and signs in as the Desktop App does: the headers carry its bearer session. */
async function desktopApp(name: string) {
  await auth.api.createUser({ body: { email: placeholderEmail(name), password: "pw for " + name, name, data: { username: name } } });
  const signIn = await auth.api.signInUsername({ body: { username: name, password: "pw for " + name }, returnHeaders: true });
  return new Headers({ authorization: `Bearer ${signIn.headers.get("set-auth-token")}` });
}

/** Opens the hand-off link as a browser would; returns the response and the browser's cookie. */
async function open(token: string) {
  const res = await auth.api.desktopOpen({ query: { token }, asResponse: true });
  return { res, browser: new Headers({ cookie: res.headers.get("set-cookie") ?? "" }) };
}

test("the Desktop App can't get a hand-off without a session", async () => {
  await expect(auth.api.desktopHandOff({ headers: new Headers() })).rejects.toThrow();
});

test("a hand-off signs the browser in as the app's User and goes to Your Videos", async () => {
  const app = await desktopApp("cam");
  const { token } = await auth.api.desktopHandOff({ headers: app });

  const { res, browser } = await open(token);

  expect(res.status).toBe(302);
  expect(res.headers.get("location")).toBe("/");
  expect((await auth.api.getSession({ headers: browser }))?.user.username).toBe("cam");
});

test("the browser stays signed in for 400 days, even if it last logged in without Remember me", async () => {
  await desktopApp("gus");
  const forgetful = await auth.api.signInUsername({ body: { username: "gus", password: "pw for gus", rememberMe: false }, returnHeaders: true });
  const { token } = await auth.api.desktopHandOff({ headers: await desktopApp("hal") });

  const res = await auth.api.desktopOpen({
    query: { token },
    headers: new Headers({ cookie: forgetful.headers.get("set-cookie")?.match(/better-auth\.dont_remember=[^;]+/)?.[0] ?? "" }),
    asResponse: true,
  });

  expect(res.headers.get("set-cookie")).toContain(`Max-Age=${400 * 24 * 60 * 60}`);
});

test("the browser's session is its own: logging out of the app leaves it signed in", async () => {
  const app = await desktopApp("dee");
  const { browser } = await open((await auth.api.desktopHandOff({ headers: app })).token);

  await auth.api.signOut({ headers: app });

  expect(await auth.api.getSession({ headers: app })).toBeNull();
  expect((await auth.api.getSession({ headers: browser }))?.user.username).toBe("dee");
});

test("a token works once; using it again goes to the log-in page", async () => {
  const { token } = await auth.api.desktopHandOff({ headers: await desktopApp("eli") });
  await open(token);

  const again = await open(token);

  expect(again.res.headers.get("location")).toBe("/login");
  expect(again.res.headers.get("set-cookie")).toBeNull();
});

test("a token older than a minute goes to the log-in page", async () => {
  const { token } = await auth.api.desktopHandOff({ headers: await desktopApp("fay") });
  vi.useFakeTimers({ now: Date.now() + 61 * 1000, toFake: ["Date"] });
  try {
    expect((await open(token)).res.headers.get("location")).toBe("/login");
  } finally {
    vi.useRealTimers();
  }
});

test("an unknown token goes to the log-in page", async () => {
  expect((await open("not-a-token")).res.headers.get("location")).toBe("/login");
});
