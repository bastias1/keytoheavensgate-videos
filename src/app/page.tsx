import { Nav } from "@/components/nav";
import { requireSession } from "@/lib/session";

export default async function DashboardPage() {
  const { user } = await requireSession();
  return (
    <>
      <Nav />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
        <h1 className="text-4xl font-extralight tracking-tight sm:text-5xl">Your Videos</h1>
        <p className="mt-2 text-lg font-light text-muted-foreground">Signed in as {user.username ?? user.name}.</p>
        <section className="glass mt-10 rounded-3xl p-10 text-center">
          <p className="text-lg font-light">No Videos yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">Uploading is coming soon.</p>
        </section>
      </main>
    </>
  );
}
