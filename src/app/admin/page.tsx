import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { VideoList } from "@/app/video-list";
import { Nav } from "@/components/nav";
import { listAllVideos, listUsers } from "@/lib/admin";
import { requireSession } from "@/lib/session";
import { mediaUrl, thumbnailKey } from "@/lib/videos";
import { CreateUserForm, UserList } from "./admin-panel";

export const metadata = { title: "Admin · Heavensgate" };

export default async function AdminPage() {
  const { user } = await requireSession();
  if (user.role !== "admin") redirect("/");
  const h = await headers();
  const [users, videos] = await Promise.all([listUsers(h), listAllVideos(h)]);
  return (
    <>
      <Nav />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
        <h1 className="text-4xl font-extralight tracking-tight sm:text-5xl">Admin</h1>
        <section className="mt-10" aria-labelledby="users-heading">
          <h2 id="users-heading" className="mb-4 text-2xl font-light">
            Users
          </h2>
          <CreateUserForm />
          <UserList users={users.map((u) => ({ id: u.id, username: u.username ?? u.id, isAdmin: u.role === "admin", isYou: u.id === user.id }))} />
        </section>
        <section className="mt-12" aria-labelledby="videos-heading">
          <h2 id="videos-heading" className="mb-4 text-2xl font-light">
            All Videos
          </h2>
          <VideoList
            empty="Nobody has uploaded a Video yet."
            videos={videos.map((v) => ({
              id: v.id,
              title: v.title,
              duration: v.duration,
              thumbnailUrl: mediaUrl(thumbnailKey(v.id)),
              owner: v.owner ?? undefined,
              createdAt: v.createdAt,
            }))}
          />
        </section>
      </main>
    </>
  );
}
