import { migrate } from "drizzle-orm/pglite/migrator";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, expect, test, vi } from "vitest";
import { db } from "@/db";
import { user, video } from "@/db/schema";
import NotFound from "./not-found";
import SharePage from "./page";

vi.mock("@/lib/session", () => ({ getSession: async () => null }));

const render = async (id: string) => renderToStaticMarkup(await SharePage({ params: Promise.resolve({ id }) }));

beforeAll(async () => {
  await migrate(db as Parameters<typeof migrate>[0], { migrationsFolder: "drizzle" });
  await db.insert(user).values({ id: "u1", name: "ayrton", email: "ayrton@users.heavensgate.invalid" });
  await db.insert(video).values([
    { id: "Ab3_-xYz09", userId: "u1", title: "Clutch 1v3", width: 1920, height: 1080, duration: 20.3, size: 20_000_000 },
    { id: "vErTiCaL01", userId: "u1", title: "Phone clip", width: 2160, height: 3840, duration: 9, size: 9_000_000 },
    { id: "BiGfIlE001", userId: "u1", title: "Long match", width: 1920, height: 1080, duration: 1800, size: 900_000_000 },
  ]);
});

test("a Share Page carries the Embed tags for its Video and shows the title and a player", async () => {
  const html = await render("Ab3_-xYz09");
  const file = "https://videos-cdn.keytoheavensgate.me/Ab3_-xYz09/video.mp4";
  const thumb = "https://videos-cdn.keytoheavensgate.me/Ab3_-xYz09/thumb.jpg";

  for (const tag of [
    `<meta property="og:site_name" content="Heavensgate"/>`,
    `<meta property="og:title" content="Clutch 1v3"/>`,
    `<meta property="og:video" content="${file}"/>`,
    `<meta property="og:video:width" content="1920"/>`,
    `<meta property="og:image" content="${thumb}"/>`,
    `<meta name="twitter:player:stream" content="${file}"/>`,
    `<meta name="theme-color" content="#0079b5"/>`,
  ])
    expect(html).toContain(tag);
  expect(html).toContain("<h1");
  expect(html).toContain(">Clutch 1v3</h1>");
  expect(html).toMatch(new RegExp(`<video[^>]*src="${file}"[^>]*poster="${thumb}"`));
  // Volume, speed and fullscreen appear only in the browser, once the skin knows the device supports them.
  for (const control of ["Play", "Seek"]) expect(html).toContain(`aria-label="${control}"`);
  expect(html).toMatch(/<button[^>]*>.*Copy link.*<\/button>/);
  expect(html).not.toContain("ayrton");
  expect(html).not.toContain('aria-label="Main"'); // visitors who aren't logged in get no nav
});

test("a large vertical Video keeps its shape at half size", async () => {
  const html = await render("vErTiCaL01");
  expect(html).toContain(`<meta property="og:video:width" content="1080"/>`);
  expect(html).toContain(`<meta property="og:video:height" content="1920"/>`);
});

test("a Video too large for Discord to play gets a large-thumbnail Embed, but still plays on the page", async () => {
  const html = await render("BiGfIlE001");
  expect(html).toContain(`<meta name="twitter:card" content="summary_large_image"/>`);
  expect(html).toContain(`<meta property="og:image" content="https://videos-cdn.keytoheavensgate.me/BiGfIlE001/thumb.jpg"/>`);
  expect(html).not.toContain("og:video");
  expect(html).toMatch(/<video[^>]*src="https:\/\/videos-cdn.keytoheavensgate.me\/BiGfIlE001\/video.mp4"/);
});

test("an unknown ID is a 404 'Video not found' page without Video tags", async () => {
  await expect(render("nope000000")).rejects.toMatchObject({ digest: expect.stringContaining("404") });
  const html = renderToStaticMarkup(<NotFound />);
  expect(html).toContain("Video not found");
  expect(html).not.toContain("og:video");
});
