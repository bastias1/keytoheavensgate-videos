"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** The Nav's pill, shared with its Log out button. */
export const navItem = "rounded-full px-3 py-1.5 whitespace-nowrap transition-colors hover:bg-white/50 sm:px-4";

/** A Nav item, filled and marked current on its `section` (default: its own page) and the pages under it ("/" only on itself). */
export function NavLink({ href, section = href, children }: { href: string; section?: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = section === "/" ? pathname === "/" : pathname === section || pathname.startsWith(`${section}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`${navItem} ${active ? "bg-white/60 font-medium" : ""}`}
    >
      {children}
    </Link>
  );
}
