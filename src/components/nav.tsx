import Link from "next/link";
import { logout } from "@/app/actions";
import { getSession } from "@/lib/session";

const item = "rounded-full px-4 py-1.5 transition-colors hover:bg-white/50";

export async function Nav() {
  const session = await getSession();
  return (
    <nav aria-label="Main" className="glass mx-auto mt-6 flex items-center gap-1 rounded-full px-2 py-1.5 text-sm">
      <Link href="/" className="rounded-full bg-white/60 px-4 py-1.5 font-medium">
        Heavensgate
      </Link>
      {session?.user.role === "admin" && (
        <Link href="/admin" className={item}>
          Admin
        </Link>
      )}
      <Link href="/settings" className={item}>
        Settings
      </Link>
      <form action={logout}>
        <button type="submit" className={item}>
          Log out
        </button>
      </form>
    </nav>
  );
}
