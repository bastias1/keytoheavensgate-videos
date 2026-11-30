// The meta tags a Share Page carries so Discord draws a playable Embed. Discord doesn't run
// JavaScript, so these must be in the initial HTML: render them as <meta> elements (React hoists
// them into <head>), not through streamed metadata.

/** The app's primary sky blue (`--primary` in globals.css), used for the Embed's accent bar. */
const ACCENT = "#0079b5";

export type ShareTag = { property: string; content: string } | { name: string; content: string };

export type SharedVideo = {
  title: string;
  fileUrl: string;
  thumbnailUrl: string;
  width: number;
  height: number;
};

export function shareTags(video: SharedVideo): ShareTag[] {
  // Discord shrinks or drops oversized players, so halve big dimensions as FxEmbed does.
  const scale = Math.max(video.width, video.height) > 1920 ? 2 : 1;
  const width = String(Math.round(video.width / scale));
  const height = String(Math.round(video.height / scale));
  return [
    { property: "og:site_name", content: "Heavensgate" },
    { property: "og:title", content: video.title },
    { property: "og:type", content: "video.other" },
    { property: "og:video", content: video.fileUrl },
    { property: "og:video:secure_url", content: video.fileUrl },
    { property: "og:video:type", content: "video/mp4" },
    { property: "og:video:width", content: width },
    { property: "og:video:height", content: height },
    { property: "og:image", content: video.thumbnailUrl },
    { property: "og:image:width", content: width },
    { property: "og:image:height", content: height },
    { name: "twitter:card", content: "player" },
    { name: "twitter:player:stream", content: video.fileUrl },
    { name: "twitter:player:width", content: width },
    { name: "twitter:player:height", content: height },
    { name: "theme-color", content: ACCENT },
  ];
}
