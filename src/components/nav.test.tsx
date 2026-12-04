import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { Nav } from "./nav";

let pathname = "/";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));
vi.mock("@/lib/session", () => ({ getSession: async () => ({ user: { role: "admin" } }) }));
vi.mock("@/app/actions", () => ({ logout: async () => {} }));

/** The labels of the Nav links marked as the current page. */
async function currentLabels(at: string) {
  pathname = at;
  const html = renderToStaticMarkup(await Nav());
  return [...html.matchAll(/<a [^>]*aria-current="page"[^>]*>([^<]+)<\/a>/g)].map((m) => m[1]);
}

test.each([
  ["/", ["Heavensgate"]],
  ["/admin", ["Admin"]],
  ["/admin/users", ["Admin"]],
  ["/admin/videos", ["Admin"]],
  ["/settings", ["Settings"]],
  ["/v/Ab3_-xYz09", []],
])("at %s the Nav marks %j as the current page", async (at, labels) => {
  expect(await currentLabels(at)).toEqual(labels);
});
