import { expect, test } from "vitest";
import { MAX_EMBED_BYTES, shareTags } from "@/lib/share-tags";

const video = {
  title: "Clutch 1v3",
  fileUrl: "https://videos-cdn.keytoheavensgate.me/abc/video.mp4",
  thumbnailUrl: "https://videos-cdn.keytoheavensgate.me/abc/thumb.jpg",
  width: 1920,
  height: 1080,
  size: 20_000_000,
};

test("a Share Page carries the full Discord Embed tag set", () => {
  expect(shareTags(video)).toEqual([
    { property: "og:site_name", content: "Heavensgate" },
    { property: "og:title", content: "Clutch 1v3" },
    { property: "og:type", content: "video.other" },
    { property: "og:video", content: video.fileUrl },
    { property: "og:video:secure_url", content: video.fileUrl },
    { property: "og:video:type", content: "video/mp4" },
    { property: "og:video:width", content: "1920" },
    { property: "og:video:height", content: "1080" },
    { property: "og:image", content: video.thumbnailUrl },
    { property: "og:image:width", content: "1920" },
    { property: "og:image:height", content: "1080" },
    { name: "twitter:card", content: "player" },
    { name: "twitter:player:stream", content: video.fileUrl },
    { name: "twitter:player:width", content: "1920" },
    { name: "twitter:player:height", content: "1080" },
    { name: "theme-color", content: "#0079b5" },
  ]);
});

function dimensions(tags: ReturnType<typeof shareTags>) {
  const get = (key: string) => tags.find((t) => ("property" in t ? t.property : t.name) === key)?.content;
  return ["og:video", "og:image", "twitter:player"].map((p) => [get(`${p}:width`), get(`${p}:height`)]);
}

test("a vertical Video keeps its shape", () => {
  expect(dimensions(shareTags({ ...video, width: 1080, height: 1920 }))).toEqual([
    ["1080", "1920"],
    ["1080", "1920"],
    ["1080", "1920"],
  ]);
});

test("a Video with a side over 1920 declares half its size, keeping the ratio", () => {
  expect(dimensions(shareTags({ ...video, width: 2560, height: 1440 }))).toEqual([
    ["1280", "720"],
    ["1280", "720"],
    ["1280", "720"],
  ]);
  expect(dimensions(shareTags({ ...video, width: 1440, height: 2560 }))[0]).toEqual(["720", "1280"]);
});

test("a Video too large for Discord to play gets a large-thumbnail Embed instead of a player", () => {
  expect(shareTags({ ...video, size: MAX_EMBED_BYTES })).toContainEqual({ name: "twitter:card", content: "player" });
  expect(shareTags({ ...video, size: MAX_EMBED_BYTES + 1 })).toEqual([
    { property: "og:site_name", content: "Heavensgate" },
    { property: "og:title", content: "Clutch 1v3" },
    { property: "og:type", content: "video.other" },
    { property: "og:image", content: video.thumbnailUrl },
    { property: "og:image:width", content: "1920" },
    { property: "og:image:height", content: "1080" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "theme-color", content: "#0079b5" },
  ]);
});
