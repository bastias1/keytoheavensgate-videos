import type { Result } from "@/lib/refused";
import type { UploadCheck } from "@/lib/upload-check";
import type { Upload } from "@/lib/videos";

// The browser's upload of one Video, from picked file to Share Link. The steps come in from the caller: the browser
// passes its file check, canvas thumbnail, server actions and XHR PUT; tests pass fakes.

export type UploadStatus = { step: "checking" } | { step: "uploading"; progress: number } | { step: "finishing" };

export type UploadSteps = {
  check(file: File): Promise<UploadCheck>;
  thumbnail(file: File): Promise<Blob>;
  start(upload: Upload): Promise<Result<{ id: string; fileUrl: string; thumbnailUrl: string }>>;
  /** PUTs to a signed URL; rejects on failure or when `signal` aborts. */
  put(url: string, body: Blob, contentType: string, signal: AbortSignal, onProgress?: (fraction: number) => void): Promise<void>;
  confirm(id: string, upload: Upload): Promise<Result<{ id: string }>>;
  /** Deletes what a started upload stored. */
  cancel(id: string): Promise<unknown>;
};

type Options = { onStatus: (status: UploadStatus) => void; signal: AbortSignal };

/** Uploads a Video and resolves with its id, or why it failed; never throws. A failure after start cleans up what was stored. */
export async function uploadVideo(file: File, title: string, { onStatus, signal }: Options, steps: UploadSteps): Promise<Result<{ id: string }>> {
  // Our own abort, so one failed PUT can stop the other; the caller's abort feeds into it.
  const stop = new AbortController();
  const abort = () => stop.abort();
  if (signal.aborted) abort();
  signal.addEventListener("abort", abort, { once: true });
  const live = { signal: stop.signal, onStatus: (status: UploadStatus) => !stop.signal.aborted && onStatus(status) };

  let startedId: string | undefined;
  let result: Result<{ id: string }>;
  try {
    result = await runSteps(file, title, live, steps, (id) => (startedId = id));
  } catch (e) {
    result = { ok: false, error: e instanceof Error ? e.message : "Upload failed. Please try again." };
  }
  signal.removeEventListener("abort", abort);
  if (!result.ok) {
    // Before cleaning up, so a PUT still running can't land after it.
    abort();
    // Best effort: the upload already failed, and a finished Video is never touched by cancel.
    if (startedId) await steps.cancel(startedId).catch(() => {});
  }
  return result;
}

async function runSteps(file: File, title: string, { onStatus, signal }: Options, steps: UploadSteps, onStarted: (id: string) => void) {
  onStatus({ step: "checking" });
  const thumbnailing = steps.thumbnail(file);
  // The check's reason beats the thumbnail's error: a file the browser can't decode is usually one the check refuses.
  thumbnailing.catch(() => {});
  const check = await steps.check(file);
  if (!check.ok) return { ok: false as const, error: check.reason };
  const thumbnail = await thumbnailing;
  signal.throwIfAborted();

  const upload = { title, size: file.size, width: check.width, height: check.height, duration: check.duration };
  const started = await steps.start(upload);
  if (!started.ok) return started;
  onStarted(started.id);
  signal.throwIfAborted();

  onStatus({ step: "uploading", progress: 0 });
  await Promise.all([
    steps.put(started.thumbnailUrl, thumbnail, "image/jpeg", signal),
    steps.put(started.fileUrl, file, "video/mp4", signal, (progress) => onStatus({ step: "uploading", progress })),
  ]);

  signal.throwIfAborted();
  onStatus({ step: "finishing" });
  return steps.confirm(started.id, upload);
}
