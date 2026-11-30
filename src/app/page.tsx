import { UploadBox } from "@/app/upload-box";
import { VideoList } from "@/app/video-list";
import { Nav } from "@/components/nav";
import { requireSession } from "@/lib/session";
import { listVideos, mediaUrl, thumbnailKey } from "@/lib/videos";

export default async function DashboardPage() {
  const { user } = await requireSession();
  const videos = (await listVideos(user.id)).map((v) => ({
    id: v.id,
    title: v.title,
    duration: v.duration,
    thumbnailUrl: mediaUrl(thumbnailKey(v.id)),
  }));
  return (
    <>
      <Nav />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
        <h1 className="text-4xl font-extralight tracking-tight sm:text-5xl">Your Videos</h1>
        <p className="mt-2 text-lg font-light text-muted-foreground">Signed in as {user.username ?? user.name}.</p>
        <section className="mt-10" aria-label="Upload a Video">
          <UploadBox />
        </section>
        <section className="mt-10" aria-label="My Videos">
          <VideoList videos={videos} />
        </section>
      </main>
    </>
  );
}
