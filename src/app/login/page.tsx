import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { LoginForm } from "./login-form";

export const metadata = { title: "Log in · Heavensgate" };

export default async function LoginPage() {
  if (await getSession()) redirect("/");
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <h1 className="mb-1 text-center text-5xl font-extralight tracking-tight">Heavensgate</h1>
        <p className="mb-8 text-center text-lg font-light text-muted-foreground">Short videos, straight into Discord.</p>
        <LoginForm />
      </div>
    </main>
  );
}
