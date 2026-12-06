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
      <div className="mt-8 mb-6 flex items-center justify-between gap-3">
        <Skeleton className="glass h-11.5 w-44 rounded-full" />
        {!videos && <Skeleton className="h-11.5 w-32 rounded-full bg-primary/30" />}
      </div>
      {videos ? <VideosLoading /> : <UsersLoading />}
    </PageSkeleton>
  );
}
