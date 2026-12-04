"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { cancelVideoUpload, confirmVideoUpload, startVideoUpload } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { checkFile } from "@/lib/upload-check";
import { type UploadStatus, type UploadSteps, uploadVideo } from "@/lib/upload-video";

type Status = { step: "idle" } | { step: "working"; upload: UploadStatus } | { step: "done"; link: string } | { step: "error"; message: string };

/** What the box shows for each pipeline step. Not cancellable while finishing: the confirm is already on its way and would still create the Video. */
const shown = {
  checking: { label: "Checking the Video…", cancellable: true },
  uploading: { label: "Uploading…", cancellable: true },
  finishing: { label: "Finishing…", cancellable: false },
} satisfies Record<UploadStatus["step"], { label: string; cancellable: boolean }>;
const progressOf = (upload: UploadStatus) => (upload.step === "uploading" ? upload.progress : upload.step === "finishing" ? 1 : undefined);

export function UploadBox() {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState<Status>({ step: "idle" });
  const [dragging, setDragging] = useState(false);
  const aborter = useRef<AbortController | null>(null);
  const working = status.step === "working";

  // Leaving mid-upload would lose it; the browser asks first.
  useEffect(() => {
    if (!working) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [working]);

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
    const controller = new AbortController();
    aborter.current = controller;
    const onStatus = (upload: UploadStatus) => !controller.signal.aborted && setStatus({ step: "working", upload });
    const result = await uploadVideo(file, title.trim() || defaultTitle(file), { onStatus, signal: controller.signal }, browserSteps);
    // A Cancel and a new upload may have come in meanwhile; leave the new one's controller alone.
    if (aborter.current === controller) aborter.current = null;
    // Cancel has already put the box back to the picked file.
    if (controller.signal.aborted) return;
    if (!result.ok) return setStatus({ step: "error", message: result.error });
    setStatus({ step: "done", link: `${location.origin}/v/${result.id}` });
    setFile(null);
  }

  function cancel() {
    aborter.current?.abort();
    setStatus({ step: "idle" });
  }

  const progress = status.step === "working" ? progressOf(status.upload) : undefined;

  return (
    <form onSubmit={upload} className="glass flex flex-col gap-4 rounded-3xl p-6">
      <label
        onDragOver={(e) => {
          e.preventDefault();
          if (!working) setDragging(true);
        }}
        // Only when leaving the drop zone itself, not when passing over the text inside it.
        onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!working) pick(e.dataTransfer.files[0]);
        }}
        className={`flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors hover:border-primary/60 has-focus-visible:border-primary ${dragging ? "border-primary bg-primary/5" : "border-primary/30"}`}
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
            {shown[status.upload.step].label}
            {progress !== undefined && ` ${Math.round(progress * 100)}%`}
          </span>
          {progress !== undefined && <Progress value={progress * 100} aria-label="Upload progress" />}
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
        <div className="flex gap-2">
          <Button type="submit" disabled={working} className="flex-1">
            {working ? "Uploading…" : "Upload"}
          </Button>
          {working && shown[status.upload.step].cancellable && (
            <Button type="button" variant="outline" onClick={cancel}>
              Cancel
            </Button>
          )}
        </div>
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
function put(url: string, body: Blob, contentType: string, signal: AbortSignal, onProgress?: (fraction: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const cancelled = () => reject(new DOMException("Upload cancelled.", "AbortError"));
    if (signal.aborted) return cancelled();
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", contentType);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (HTTP ${xhr.status}). Please try again.`)));
    xhr.onerror = () => reject(new Error("Upload failed. Check your connection and try again."));
    xhr.onabort = cancelled;
    signal.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(body);
  });
}

/** The real steps: the MP4 header check, a canvas thumbnail, the server actions and XHR. */
const browserSteps: UploadSteps = {
  check: checkFile,
  thumbnail: makeThumbnail,
  start: startVideoUpload,
  put,
  confirm: confirmVideoUpload,
  cancel: cancelVideoUpload,
};
