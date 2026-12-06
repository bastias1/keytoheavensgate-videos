"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CreateUserDialog } from "./admin-panel";

const tabs = [
  { href: "/admin/users", label: "Users" },
  { href: "/admin/videos", label: "Videos" },
];

/** The Admin tab bar, styled like the Nav, paired with Create User on the Users tab. */
export function Tabs() {
  const pathname = usePathname();
  return (
    <div className="mt-8 mb-6 flex flex-wrap items-stretch justify-between gap-3">
      <nav aria-label="Admin" className="glass flex w-fit items-center gap-1 rounded-full px-2 py-1.5 text-sm">
        {tabs.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={`rounded-full px-4 py-1.5 transition-colors hover:bg-white/50 ${active ? "bg-white/60 font-medium" : ""}`}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
      {pathname.startsWith("/admin/users") && <CreateUserDialog />}
    </div>
  );
}
