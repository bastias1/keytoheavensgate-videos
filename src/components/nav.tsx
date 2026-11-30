import Link from "next/link";
import { logout } from "@/app/actions";

export function Nav() {
  return (
    <nav aria-label="Main" className="glass mx-auto mt-6 flex items-center gap-1 rounded-full px-2 py-1.5 text-sm">
      <Link href="/" className="rounded-full bg-white/60 px-4 py-1.5 font-medium">
        Heavensgate
      </Link>
      <Link href="/settings" className="rounded-full px-4 py-1.5 transition-colors hover:bg-white/50">
        Settings
      </Link>
      <form action={logout}>
        <button type="submit" className="rounded-full px-4 py-1.5 transition-colors hover:bg-white/50">
          Log out
        </button>
      </form>
    </nav>
  );
}
