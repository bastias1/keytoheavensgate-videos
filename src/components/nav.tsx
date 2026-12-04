import { logout } from "@/app/actions";
import { getSession } from "@/lib/session";
import { NavLink, navItem } from "./nav-link";

export async function Nav() {
  const session = await getSession();
  return (
    <nav aria-label="Main" className="glass mx-auto mt-6 flex items-center gap-1 rounded-full px-2 py-1.5 text-sm">
      <NavLink href="/">Heavensgate</NavLink>
      {session?.user.role === "admin" && <NavLink href="/admin">Admin</NavLink>}
      <NavLink href="/settings">Settings</NavLink>
      <form action={logout}>
        <button type="submit" className={navItem}>
          Log out
        </button>
      </form>
    </nav>
  );
}
