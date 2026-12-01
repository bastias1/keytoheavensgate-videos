import { notFound } from "next/navigation";
import { Nav } from "@/components/nav";
import { getSession } from "@/lib/session";
import { shareTags } from "@/lib/share-tags";
import { fileKey, findVideo, mediaUrl, thumbnailKey } from "@/lib/videos";
import { Player } from "./player";
import { ShareButton } from "./share-button";

// The public Share Page, server-rendered. Every visitor who isn't logged in, Discord's crawler included, gets the same HTML.
export default async function SharePage({ params }: { params: Promise<{ id: string }> }) {
  const found = await findVideo((await params).id);
  if (!found) notFound();
  const video = {
    title: found.title,
    fileUrl: mediaUrl(fileKey(found.id)),
    thumbnailUrl: mediaUrl(thumbnailKey(found.id)),
    width: found.width,
    height: found.height,
  };
  // Only logged-in Users get the nav; the people a link is shared with see just the Video.
  const session = await getSession();

  return (
    <>
      {session && <Nav />}
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
        <title>{video.title}</title>
        {shareTags(video).map((tag) => (
          <meta key={"property" in tag ? tag.property : tag.name} {...tag} />
        ))}
        <h1 className="mb-6 text-4xl font-extralight tracking-tight break-words">{video.title}</h1>
        <Player title={video.title} src={video.fileUrl} poster={video.thumbnailUrl} width={video.width} height={video.height} />
        <div className="mt-4 flex justify-end">
          <ShareButton title={video.title} />
        </div>
      </main>
    </>
  );
}
