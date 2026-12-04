import { DownloadIcon } from "lucide-react";
import { logout } from "@/app/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { isAdmin } from "@/lib/auth";
import { LATEST_DESKTOP_APP_VERSION } from "@/lib/desktop";
import { getSession } from "@/lib/session";
import { mediaUrl } from "@/lib/videos";
import { NavLink, navItem } from "./nav-link";
import { Title } from "./title";

export async function Nav() {
  const session = await getSession();
  return (
    <div className="mx-auto mt-6 flex items-center gap-2">
      <Title />
      <nav aria-label="Main" className="glass flex items-center gap-1 rounded-full px-2 py-1.5 text-sm">
        <NavLink href="/">Videos</NavLink>
        {/* Straight to the first tab: /admin only redirects there, which loads the page twice. */}
        {session && isAdmin(session.user) && (
          <NavLink href="/admin/users" section="/admin">
            Admin
          </NavLink>
        )}
        <NavLink href="/settings">Settings</NavLink>
        <form action={logout}>
          <button type="submit" className={navItem}>
            Log out
          </button>
        </form>
      </nav>
      <DesktopAppDialog />
    </div>
  );
}

/** The Desktop App download: a blue pill beside the Nav that opens a dialog. Hidden on phones: the app only runs on Windows. */
function DesktopAppDialog() {
  return (
    <Dialog>
      {/* Stretched to the Nav pill's height; the shadow is the glass one. */}
      <DialogTrigger render={<Button className="hidden h-auto self-stretch rounded-full px-4 shadow-[0_8px_32px_oklch(0.55_0.1_240/25%)] sm:inline-flex" />}>
        <DownloadIcon />
        Desktop App
      </DialogTrigger>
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
        <a href={mediaUrl(`desktop/Heavensgate-Setup-${LATEST_DESKTOP_APP_VERSION}.exe`)} className={buttonVariants()}>
          Download for Windows
        </a>
      </DialogContent>
    </Dialog>
  );
}
