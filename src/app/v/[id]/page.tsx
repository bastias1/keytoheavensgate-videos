import { notFound } from "next/navigation";
import { shareTags } from "@/lib/share-tags";
import { fileKey, findVideo, thumbnailKey } from "@/lib/videos";

const media = process.env.MEDIA_URL ?? "https://videos-cdn.keytoheavensgate.me";

// The public Share Page. Everyone, Discord's crawler included, gets the same server-rendered HTML.
export default async function SharePage({ params }: { params: Promise<{ id: string }> }) {
  const found = await findVideo((await params).id);
  if (!found) notFound();
  const video = {
    title: found.title,
    fileUrl: `${media}/${fileKey(found.id)}`,
    thumbnailUrl: `${media}/${thumbnailKey(found.id)}`,
    width: found.width,
    height: found.height,
  };

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
      <title>{video.title}</title>
      {shareTags(video).map((tag) => (
        <meta key={"property" in tag ? tag.property : tag.name} {...tag} />
      ))}
      <h1 className="mb-6 text-4xl font-extralight tracking-tight break-words">{video.title}</h1>
      <video
        controls
        playsInline
        preload="metadata"
        poster={video.thumbnailUrl}
        src={video.fileUrl}
        aria-label={video.title}
        className="w-full rounded-3xl bg-black"
      />
    </main>
  );
}
