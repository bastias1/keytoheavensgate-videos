"use client";

import { useState } from "react";
import { toast } from "sonner";
import { confirmVideoUpload, startVideoUpload } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { checkFile } from "@/lib/upload-check";

type Status =
  | { step: "idle" }
  | { step: "working"; label: string; progress?: number }
  | { step: "done"; link: string }
  | { step: "error"; message: string };

export function UploadBox() {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState<Status>({ step: "idle" });

  const defaultTitle = (picked: File) => picked.name.replace(/\.[^.]+$/, "").slice(0, 100);

  function pick(picked: File | undefined) {
    if (!picked) return;
    setFile(picked);
    setTitle(defaultTitle(picked));
    setStatus({ step: "idle" });
  }

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    try {
      setStatus({ step: "working", label: "Checking the Video…" });
      const check = await checkFile(file);
      if (!check.ok) return setStatus({ step: "error", message: check.reason });
      const thumbnail = await makeThumbnail(file);

      const declared = { title: title.trim() || defaultTitle(file), size: file.size, width: check.width, height: check.height, duration: check.duration };
      const started = await startVideoUpload(declared);
      if (!started.ok) return setStatus({ step: "error", message: started.error });

      setStatus({ step: "working", label: "Uploading…", progress: 0 });
      await put(started.thumbnailUrl, thumbnail, "image/jpeg");
      await put(started.fileUrl, file, "video/mp4", (progress) => setStatus({ step: "working", label: "Uploading…", progress }));

      setStatus({ step: "working", label: "Finishing…", progress: 1 });
      const confirmed = await confirmVideoUpload(started.id, declared);
      if (!confirmed.ok) return setStatus({ step: "error", message: confirmed.error });
      setStatus({ step: "done", link: `${location.origin}/v/${confirmed.id}` });
      setFile(null);
    } catch (err) {
      setStatus({ step: "error", message: err instanceof Error ? err.message : "Upload failed. Please try again." });
    }
  }

  const working = status.step === "working";

  return (
    <form onSubmit={upload} className="glass flex flex-col gap-4 rounded-3xl p-6">
      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (!working) pick(e.dataTransfer.files[0]);
        }}
        className="flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 border-dashed border-primary/30 px-4 py-8 text-center hover:border-primary/60 has-focus-visible:border-primary"
      >
        <span className="text-lg font-light">{file ? file.name : "Pick or drop an MP4"}</span>
        <span className="text-sm text-muted-foreground">H.264, up to 90 seconds and 400 MB</span>
        <input
          type="file"
          accept="video/mp4,.mp4"
          disabled={working}
          onChange={(e) => pick(e.target.files?.[0])}
          className="sr-only"
        />
      </label>

      {file && (
        <div className="flex flex-col gap-2">
          <Label htmlFor="title">Title</Label>
          <Input id="title" value={title} maxLength={100} disabled={working} onChange={(e) => setTitle(e.target.value)} />
        </div>
      )}

      {status.step === "working" && (
        <div className="flex flex-col gap-2" aria-live="polite">
          <span className="text-sm text-muted-foreground">
            {status.label}
            {status.progress !== undefined && ` ${Math.round(status.progress * 100)}%`}
          </span>
          {status.progress !== undefined && (
            <Progress value={status.progress * 100} aria-label="Upload progress" />
          )}
        </div>
      )}

      {status.step === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {status.message}
        </p>
      )}

      {status.step === "done" && (
        <div className="flex flex-col gap-2" aria-live="polite">
          <Label htmlFor="share-link">Share Link</Label>
          <div className="flex gap-2">
            <Input id="share-link" value={status.link} readOnly onFocus={(e) => e.target.select()} />
            <Button
              type="button"
              variant="outline"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(status.link);
                  toast.success("Link copied");
                } catch {
                  toast.error("Couldn't copy. Select the link and copy it instead.");
                }
              }}
            >
              Copy
            </Button>
          </div>
        </div>
      )}

      {file && (
        <Button type="submit" disabled={working}>
          {working ? "Uploading…" : "Upload"}
        </Button>
      )}
    </form>
  );
}

/** A JPEG of the frame at about 1 s (or the middle of shorter Videos). */
function makeThumbnail(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    const fail = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This browser can't read the Video to make a thumbnail."));
    };
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.onloadedmetadata = () => (video.currentTime = Math.min(1, video.duration / 2));
    video.onseeked = () => {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext("2d")?.drawImage(video, 0, 0);
      URL.revokeObjectURL(url);
      canvas.toBlob((jpeg) => (jpeg ? resolve(jpeg) : fail()), "image/jpeg", 0.85);
    };
    video.onerror = fail;
    video.src = url;
  });
}

/** PUT to a signed URL; XHR because fetch can't report upload progress. */
function put(url: string, body: Blob, contentType: string, onProgress?: (fraction: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", contentType);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (HTTP ${xhr.status}). Please try again.`)));
    xhr.onerror = () => reject(new Error("Upload failed. Check your connection and try again."));
    xhr.send(body);
  });
}
