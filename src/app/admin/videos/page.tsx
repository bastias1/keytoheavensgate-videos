import { headers } from "next/headers";
import Link from "next/link";
import { VideoList } from "@/app/video-list";
import { PendingList } from "@/components/loading";
import { listAllVideos, listUsernames, VIDEOS_PER_PAGE } from "@/lib/admin";
import { mediaUrl, thumbnailKey } from "@/lib/videos";
import { Pager } from "../pager";
import { VideoFilters } from "./video-filters";

export const metadata = { title: "Videos · Admin · Heavensgate" };

type SearchParams = Record<string, string | string[] | undefined>;

export default async function VideosPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const one = (name: string) => (typeof params[name] === "string" ? params[name] : undefined);
  const filters = { user: one("user"), from: one("from"), to: one("to") };
  const tz = one("tz");
  const h = await headers();
  const [{ videos, total, page }, usernames] = await Promise.all([
    listAllVideos(h, { ...filters, tz, page: Number(one("page")) }),
    listUsernames(h),
  ]);
  const kept = Object.fromEntries(Object.entries({ ...filters, tz }).filter((e): e is [string, string] => !!e[1]));
  const filtered = Object.values(filters).some(Boolean);
  const nobodyUploaded = !total && (!filtered || !(await listAllVideos(h, {})).total);

  return (
    <>
      <VideoFilters usernames={usernames} current={filters} />
      <PendingList label="Loading Videos">
        {nobodyUploaded ? (
          <p className="text-muted-foreground">Nobody has uploaded a Video yet.</p>
        ) : !total ? (
          <p className="text-muted-foreground">
            No Videos match these filters.{" "}
            <Link href="/admin/videos" className="text-foreground underline underline-offset-4">
              Clear filters
            </Link>
          </p>
        ) : (
          <VideoList
            videos={videos.map((v) => ({
              id: v.id,
              title: v.title,
              duration: v.duration,
              thumbnailUrl: mediaUrl(thumbnailKey(v.id)),
              owner: v.owner ?? undefined,
              createdAt: v.createdAt,
            }))}
          />
        )}
      </PendingList>
      <Pager page={page} pages={Math.ceil(total / VIDEOS_PER_PAGE)} params={kept} />
    </>
  );
}
