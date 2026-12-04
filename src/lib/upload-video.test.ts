import { expect, test } from "vitest";
import { type UploadStatus, type UploadSteps, uploadVideo } from "@/lib/upload-video";

const file = new File([new Uint8Array(1000)], "clutch.mp4", { type: "video/mp4" });

/** Steps that succeed and log what ran; `overrides` replace any of them. */
function fakeSteps(overrides: Partial<UploadSteps> = {}) {
  const log: string[] = [];
  const steps: UploadSteps = {
    async check() {
      log.push("check");
      return { ok: true, width: 1920, height: 1080, duration: 20 };
    },
    async thumbnail() {
      log.push("thumbnail");
      return new Blob(["jpeg"]);
    },
    async start(upload) {
      log.push(`start ${upload.title}`);
      return { ok: true, id: "Ab3_-xYz09", fileUrl: "https://r2.test/file", thumbnailUrl: "https://r2.test/thumb" };
    },
    async put(url, _body, _type, _signal, onProgress) {
      log.push(`put ${url}`);
      onProgress?.(0.5);
    },
    async confirm(id) {
      log.push(`confirm ${id}`);
      return { ok: true, id };
    },
    async cancel(id) {
      log.push(`cancel ${id}`);
    },
    ...overrides,
  };
  return { steps, log };
}

async function run(steps: UploadSteps, signal = new AbortController().signal) {
  const statuses: UploadStatus[] = [];
  const result = await uploadVideo(file, "Clutch", { onStatus: (s) => statuses.push(s), signal }, steps);
  return { result, statuses };
}

test("an upload checks and thumbnails the file, starts, puts both files, then confirms", async () => {
  const { steps, log } = fakeSteps();

  const { result, statuses } = await run(steps);

  expect(result).toEqual({ ok: true, id: "Ab3_-xYz09" });
  expect(log.slice(0, 2).sort()).toEqual(["check", "thumbnail"]);
  expect(log[2]).toBe("start Clutch");
  expect(log.slice(3, 5).sort()).toEqual(["put https://r2.test/file", "put https://r2.test/thumb"]);
  expect(log[5]).toBe("confirm Ab3_-xYz09");
  expect(statuses).toEqual([{ step: "checking" }, { step: "uploading", progress: 0 }, { step: "uploading", progress: 0.5 }, { step: "finishing" }]);
});

test("a file the check refuses gets its reason, and nothing is started", async () => {
  const { steps, log } = fakeSteps({ check: async () => ({ ok: false, reason: "This Video is encoded as hvc1." }) });

  const { result } = await run(steps);

  expect(result).toEqual({ ok: false, error: "This Video is encoded as hvc1." });
  expect(log.some((step) => step.startsWith("start"))).toBe(false);
});

test("a refused start gets its reason, and there is nothing to cancel", async () => {
  const { steps, log } = fakeSteps({ start: async () => ({ ok: false, error: "Videos can be at most 400 MB." }) });

  const { result } = await run(steps);

  expect(result).toEqual({ ok: false, error: "Videos can be at most 400 MB." });
  expect(log.some((step) => step.startsWith("cancel"))).toBe(false);
});

test("a failed file upload cancels the started upload and says why", async () => {
  const { steps, log } = fakeSteps({
    put: async (url) => {
      if (url.endsWith("/file")) throw new Error("Upload failed (HTTP 403). Please try again.");
    },
  });

  const { result } = await run(steps);

  expect(result).toEqual({ ok: false, error: "Upload failed (HTTP 403). Please try again." });
  expect(log).toContain("cancel Ab3_-xYz09");
  expect(log.some((step) => step.startsWith("confirm"))).toBe(false);
});

test("a failed thumbnail upload stops the file upload too, before cleaning up, and reports nothing after", async () => {
  let fileAborted = false;
  const { steps, log } = fakeSteps({
    put: (url, _body, _type, signal, onProgress) => {
      if (url.endsWith("/thumb")) return Promise.reject(new Error("Upload failed (HTTP 500). Please try again."));
      // The big file is still going when the thumbnail fails.
      return new Promise((_, reject) =>
        signal.addEventListener("abort", () => {
          fileAborted = true;
          onProgress?.(0.9);
          reject(new DOMException("Aborted", "AbortError"));
        }),
      );
    },
  });

  const { result, statuses } = await run(steps);

  expect(result).toEqual({ ok: false, error: "Upload failed (HTTP 500). Please try again." });
  expect(fileAborted).toBe(true);
  expect(log).toContain("cancel Ab3_-xYz09");
  expect(statuses.at(-1)).toEqual({ step: "uploading", progress: 0 });
});

test("aborting mid-upload cancels the started upload and never confirms", async () => {
  const controller = new AbortController();
  const { steps, log } = fakeSteps({
    // Hangs like a real PUT until the abort arrives.
    put: (_url, _body, _type, signal) =>
      new Promise((_, reject) => {
        signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
        controller.abort();
      }),
  });

  const { result } = await run(steps, controller.signal);

  expect(result.ok).toBe(false);
  expect(log).toContain("cancel Ab3_-xYz09");
  expect(log.some((step) => step.startsWith("confirm"))).toBe(false);
});
