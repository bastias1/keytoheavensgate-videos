import { Nav } from "@/components/nav";
import { buttonVariants } from "@/components/ui/button";
import { requireSession } from "@/lib/session";
import { mediaUrl } from "@/lib/videos";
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
        <section className="glass mt-6 flex flex-col gap-4 rounded-3xl p-6">
          <h2 className="text-lg font-medium">Desktop App for Windows</h2>
          <p className="text-sm text-muted-foreground">
            Right-click an .mp4 or .mkv and choose <span className="text-foreground">Send to Heavensgate</span>: it
            uploads the Video and copies its Share Link.
          </p>
          <p className="text-sm text-muted-foreground">
            The first time, Windows says <span className="text-foreground">“Windows protected your PC”</span>. Choose{" "}
            <span className="text-foreground">More info → Run anyway</span>.
          </p>
          <a href={mediaUrl("desktop/Heavensgate-Setup.exe")} className={buttonVariants({ className: "mt-2" })}>
            Download for Windows
          </a>
        </section>
      </main>
    </>
  );
}
