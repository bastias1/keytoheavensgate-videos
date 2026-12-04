"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

// Copied from the Front Page's Title (keytoheavensgate-front-page/src/components/title.tsx); keep the two in step.
const WORD = "keytoheavensgate";
// One loop, in ms: type in Gate Script, turn readable left to right, hold, delete, pause.
const TYPE = 1000, REVEAL = 800, HOLD = 4000, DELETE = 600, PAUSE = 1500;
const LOOP = TYPE + REVEAL + HOLD + DELETE + PAUSE;
const FLICKER = 120; // each letter flickers between the two scripts this long before it settles

/** What the title shows `ms` into the loop: how many letters, and which of them are still Gate Script. */
function titleAt(ms: number) {
  const n = WORD.length;
  const t = ms % LOOP;
  if (t < TYPE) return { shown: Math.ceil((t / TYPE) * n), gate: () => true };
  if (t < TYPE + REVEAL) {
    const r = t - TYPE;
    return {
      shown: n,
      gate: (i: number) => {
        const since = r - (i / n) * (REVEAL - FLICKER);
        return since < 0 || (since < FLICKER && Math.floor(since / 40) % 2 === 0);
      },
    };
  }
  if (t < TYPE + REVEAL + HOLD) return { shown: n, gate: () => false };
  const d = t - TYPE - REVEAL - HOLD;
  return { shown: d < DELETE ? Math.floor((1 - d / DELETE) * n) : 0, gate: () => false };
}

/** "keytoheavensgate" written in Gate Script, turning readable, then deleted, on a loop; a link home, left of the Nav. Not shown below `lg`, where it would run into the Nav. */
export function Title() {
  // null: the readable word, still. That is the first paint, and all that reduced motion ever shows.
  const [ms, setMs] = useState<number | null>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    const id = setInterval(() => setMs(performance.now() - start), 40);
    return () => clearInterval(id);
  }, []);

  const still = ms === null;
  const { shown, gate } = titleAt(ms ?? TYPE + REVEAL);
  return (
    // Not an h1: every page has its own. Centred on the Nav pill (24px down, 46px tall).
    <Link
      href="/"
      aria-label={WORD}
      className="fixed top-[33px] left-10 z-10 hidden h-7 items-center text-lg font-medium tracking-[0.02em] lg:flex"
    >
      {[...WORD.slice(0, shown)].map((c, i) => (
        <span key={i} aria-hidden className={gate(i) ? "font-gate" : undefined}>
          {c}
        </span>
      ))}
      {!still && <span aria-hidden className="ml-0.5 h-5 w-px bg-current [animation:caret_1s_steps(1)_infinite]" />}
    </Link>
  );
}
