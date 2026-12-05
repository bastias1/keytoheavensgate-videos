// THROWAWAY (ticket 01): a Share Page for a hand-uploaded test file, used to find the largest
// Video Discord will play inline. Delete this route once the result is recorded.
// Usage: /embed-test?key=test-400.mp4&thumb=test-400.jpg&w=1920&h=1080
import { shareTags } from "@/lib/share-tags";

export default async function EmbedTestPage({ searchParams }: PageProps<"/embed-test">) {
  const { key, thumb, w, h } = await searchParams;
  if (typeof key !== "string" || typeof thumb !== "string" || !Number(w) || !Number(h)) {
    return <main className="p-12">Usage: /embed-test?key=test-400.mp4&amp;thumb=test-400.jpg&amp;w=1920&amp;h=1080</main>;
  }
  const media = process.env.MEDIA_URL ?? "https://videos-cdn.keytoheavensgate.me";
  const objectUrl = (k: string) => `${media}/${k.split("/").map(encodeURIComponent).join("/")}`;
  const video = {
    title: `Embed test: ${key}`,
    fileUrl: objectUrl(key),
    thumbnailUrl: objectUrl(thumb),
    width: Number(w),
    height: Number(h),
    size: 0, // Always offer the player: finding Discord's limit is the point of this page.
  };

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
      {shareTags(video).map((tag) => (
        <meta key={"property" in tag ? tag.property : tag.name} {...tag} />
      ))}
      <h1 className="mb-6 text-4xl font-extralight tracking-tight">{video.title}</h1>
      <video
        controls
        playsInline
        preload="metadata"
        poster={video.thumbnailUrl}
        src={video.fileUrl}
        aria-label={video.title}
        className="w-full rounded-3xl"
      />
    </main>
  );
}
