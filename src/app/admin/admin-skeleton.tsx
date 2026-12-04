"use client";

import { usePathname } from "next/navigation";
import { PageSkeleton } from "@/components/loading";
import { Skeleton } from "@/components/ui/skeleton";
import VideosLoading from "./videos/loading";
import UsersLoading from "./users/loading";

/** The Admin page's first-load skeleton: Nav, title, tab bar, then the placeholder of the tab being opened. */
export function AdminSkeleton() {
  const videos = usePathname().startsWith("/admin/videos");
  return (
    <PageSkeleton>
      <Skeleton className="glass mt-8 mb-6 h-11.5 w-44 rounded-full" />
      {videos ? <VideosLoading /> : <UsersLoading />}
    </PageSkeleton>
  );
}
