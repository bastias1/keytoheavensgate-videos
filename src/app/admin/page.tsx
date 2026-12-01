import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { VideoList } from "@/app/video-list";
import { ListSpinner } from "@/components/loading";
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
          <Suspense fallback={<ListSpinner label="Loading Users" />}>
            <Users h={h} youId={user.id} />
          </Suspense>
        </section>
        <section className="mt-12" aria-labelledby="videos-heading">
          <h2 id="videos-heading" className="mb-4 text-2xl font-light">
            All Videos
          </h2>
          <Suspense fallback={<ListSpinner label="Loading Videos" />}>
            <AllVideos h={h} />
          </Suspense>
        </section>
      </main>
    </>
  );
}

async function Users({ h, youId }: { h: Headers; youId: string }) {
  const users = await listUsers(h);
  return <UserList users={users.map((u) => ({ id: u.id, username: u.username ?? u.id, isAdmin: u.role === "admin", isYou: u.id === youId }))} />;
}

async function AllVideos({ h }: { h: Headers }) {
  const videos = await listAllVideos(h);
  return (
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
  );
}
