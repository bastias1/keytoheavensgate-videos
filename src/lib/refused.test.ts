import { expect, test } from "vitest";
import { Refused, refusable } from "@/lib/refused";

test("a refusal becomes a failed result with its message; other errors still throw", async () => {
  expect(await refusable(async () => ({ id: "abc" }))).toEqual({ ok: true, id: "abc" });
  expect(await refusable(async () => Promise.reject(new Refused("Video not found.")))).toEqual({ ok: false, error: "Video not found." });
  await expect(refusable(async () => Promise.reject(new Error("database down")))).rejects.toThrow("database down");
});
