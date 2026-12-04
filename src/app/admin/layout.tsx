import { redirect } from "next/navigation";
import { Nav } from "@/components/nav";
import { requireSession } from "@/lib/session";
import { Tabs } from "./tabs";

export const metadata = { title: "Admin · Heavensgate" };

// Not the only guard: every admin rule in src/lib/admin.ts checks the role again.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireSession();
  if (user.role !== "admin") redirect("/");
  return (
    <>
      <Nav />
      {/* `group`: a pending filter or pager dims the tab's PendingList. */}
      <main className="group mx-auto w-full max-w-3xl flex-1 px-4 py-12">
        <h1 className="text-4xl font-extralight tracking-tight sm:text-5xl">Admin</h1>
        <Tabs />
        {children}
      </main>
    </>
  );
}
