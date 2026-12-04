import { logout } from "@/app/actions";
import { buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { getSession } from "@/lib/session";
import { mediaUrl } from "@/lib/videos";
import { NavLink, navItem } from "./nav-link";

export async function Nav() {
  const session = await getSession();
  return (
    <nav aria-label="Main" className="glass mx-auto mt-6 flex items-center gap-1 rounded-full px-2 py-1.5 text-sm">
      <NavLink href="/">Heavensgate</NavLink>
      {session?.user.role === "admin" && <NavLink href="/admin">Admin</NavLink>}
      <NavLink href="/settings">Settings</NavLink>
      <DesktopAppDialog />
      <form action={logout}>
        <button type="submit" className={navItem}>
          Log out
        </button>
      </form>
    </nav>
  );
}

/** The Desktop App download, in a dialog. Hidden on phones: the app only runs on Windows and the Nav is full there. */
function DesktopAppDialog() {
  return (
    <Dialog>
      <DialogTrigger render={<button type="button" className={`${navItem} hidden sm:inline-block`} />}>Desktop App</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Desktop App for Windows</DialogTitle>
          <DialogDescription>
            Right-click an .mp4 or .mkv and choose <span className="text-foreground">Send to Heavensgate</span>: it uploads
            the Video and copies its Share Link.
          </DialogDescription>
        </DialogHeader>
        <p className="text-muted-foreground">
          The first time, Windows says <span className="text-foreground">“Windows protected your PC”</span>. Choose{" "}
          <span className="text-foreground">More info → Run anyway</span>.
        </p>
        <a href={mediaUrl("desktop/Heavensgate-Setup.exe")} className={buttonVariants()}>
          Download for Windows
        </a>
      </DialogContent>
    </Dialog>
  );
}
