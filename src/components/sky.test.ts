import { describe, expect, it } from "vitest";
import { oklchToSrgb } from "./sky";

describe("oklchToSrgb", () => {
  it("maps white and black to the ends of sRGB", () => {
    expect(oklchToSrgb(1, 0, 0).map((c) => c.toFixed(3))).toEqual(["1.000", "1.000", "1.000"]);
    expect(oklchToSrgb(0, 0, 0)).toEqual([0, 0, 0]);
  });

  it("keeps the site's primary blue blue", () => {
    const [r, g, b] = oklchToSrgb(0.55, 0.13, 240);
    expect(b).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(r);
  });
});
