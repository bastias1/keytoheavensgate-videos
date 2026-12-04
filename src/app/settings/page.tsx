import { Nav } from "@/components/nav";
import { requireSession } from "@/lib/session";
import { PasswordForm } from "./password-form";

export const metadata = { title: "Settings · Heavensgate" };

export default async function SettingsPage() {
  const { user } = await requireSession();
  return (
    <>
      <Nav />
      <main className="mx-auto w-full max-w-sm flex-1 px-4 py-12">
        <h1 className="text-4xl font-extralight tracking-tight sm:text-5xl">Settings</h1>
        <p className="mt-2 mb-8 text-lg font-light text-muted-foreground">
          Signed in as <span className="font-normal text-foreground">{user.username ?? user.name}</span>.
        </p>
        <PasswordForm />
      </main>
    </>
  );
}
