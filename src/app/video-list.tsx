"use client";

import { useState } from "react";
import { toast } from "sonner";
import { deleteVideoAction } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { Button } from "@/components/ui/button";

/** `owner` is shown in the Admin's list of every Video. */
export type ListedVideo = { id: string; title: string; duration: number; size: number; thumbnailUrl: string; owner?: string; createdAt: Date };

const formatDuration = (seconds: number) => {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

const formatSize = (bytes: number) => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.max(0.1, bytes / 1e6).toFixed(1)} MB`);

export function VideoList({ videos, empty = "No Videos yet. Upload one above." }: { videos: ListedVideo[]; empty?: string }) {
  if (!videos.length) return <p className="text-muted-foreground">{empty}</p>;
  return (
    <ul className="flex flex-col gap-3">
      {videos.map((video) => (
        <VideoRow key={video.id} video={video} />
      ))}
    </ul>
  );
}

function VideoRow({ video }: { video: ListedVideo }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setDeleting(true);
    setError(null);
    try {
      const result = await deleteVideoAction(video.id);
      if (!result.ok) setError(result.error);
    } catch {
      setError("Couldn't delete the Video. Please try again.");
    }
    setDeleting(false);
  }

  return (
    <li className="glass flex flex-wrap items-center gap-4 rounded-3xl p-3">
      {/* eslint-disable-next-line @next/next/no-img-element -- served straight from R2, no optimisation needed */}
      <img src={video.thumbnailUrl} alt="" loading="lazy" className="h-16 w-28 shrink-0 rounded-2xl bg-black object-cover" />
      {/* A minimum width, so on a phone the buttons wrap below instead of squeezing the title. */}
      <div className="min-w-40 flex-1">
        <a href={`/v/${video.id}`} className="block truncate text-lg font-light hover:underline">
          {video.title}
        </a>
        <span className="text-sm text-muted-foreground">
          {formatDuration(video.duration)} · {formatSize(video.size)}
          {video.owner && ` · ${video.owner}`}
          {" · "}
          {/* Server and browser time zones differ; the browser's wins. */}
          <time dateTime={video.createdAt.toISOString()} title={video.createdAt.toLocaleString()} suppressHydrationWarning>
            {video.createdAt.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
          </time>
        </span>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
      <div className="ml-auto flex gap-2">
        <Button
          variant="outline"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(`${location.origin}/v/${video.id}`);
              toast.success("Link copied");
            } catch {
              setError("Couldn't copy. Open the Video and copy its address instead.");
            }
          }}
        >
          Copy link
          <span className="sr-only"> for {video.title}</span>
        </Button>
        <ConfirmButton
          label="Delete"
          target={video.title}
          title={`Delete "${video.title}"?`}
          description="Its Share Link will stop working."
          pending={deleting}
          pendingLabel="Deleting…"
          onConfirm={remove}
        />
      </div>
    </li>
  );
}
