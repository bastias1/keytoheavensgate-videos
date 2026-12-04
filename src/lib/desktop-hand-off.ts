import type { BetterAuthPlugin } from "better-auth";
import { createAuthEndpoint, sessionMiddleware } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { generateRandomString } from "better-auth/crypto";

const PREFIX = "desktop-hand-off:";
const LIFETIME = 60 * 1000;

/** Signs a browser in from the Desktop App with a single-use token, as a new session of its own (ADR 0005). */
export const desktopHandOff = () =>
  ({
    id: "desktop-hand-off",
    endpoints: {
      /** The Desktop App, with its bearer session, asks for a token that works once, within a minute. */
      desktopHandOff: createAuthEndpoint("/desktop/hand-off", { method: "POST", use: [sessionMiddleware] }, async (c) => {
        const token = generateRandomString(32);
        await c.context.internalAdapter.createVerificationValue({
          identifier: PREFIX + token,
          value: c.context.session.user.id,
          expiresAt: new Date(Date.now() + LIFETIME),
        });
        return c.json({ token });
      }),
      /** The browser opens the token's link: a new session of its own (not the app's), then Your Videos. */
      desktopOpen: createAuthEndpoint("/desktop/open", { method: "GET" }, async (c) => {
        const token = c.query?.token;
        const handOff = typeof token === "string" && (await c.context.internalAdapter.consumeVerificationValue(PREFIX + token));
        const user = handOff && (await c.context.internalAdapter.findUserById(handOff.value));
        if (!user) throw c.redirect("/login");
        const session = await c.context.internalAdapter.createSession(user.id);
        // false: remembered for 400 days, whatever this browser chose at its last log-in.
        await setSessionCookie(c, { session, user }, false);
        throw c.redirect("/");
      }),
    },
  }) satisfies BetterAuthPlugin;
