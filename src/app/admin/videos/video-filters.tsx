"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Filters = { user?: string; from?: string; to?: string };

/** User and upload-day filters that apply on change, kept in the URL. */
export function VideoFilters({ usernames, current }: { usernames: string[]; current: Filters }) {
  const router = useRouter();
  // Controlled, not remounted, so a date input keeps focus while its segments are typed;
  // reset only when the URL's filters change from elsewhere (Clear filters, back button).
  const [shown, setShown] = useState(current);
  const [synced, setSynced] = useState(current);
  if (JSON.stringify(synced) !== JSON.stringify(current)) {
    setSynced(current);
    setShown(current);
  }

  function set(changed: Filters) {
    const next = { ...shown, ...changed };
    setShown(next);
    const params = new URLSearchParams();
    for (const [name, value] of Object.entries(next)) if (value) params.set(name, value);
    // Days are the browser's days; a new filter starts again at page 1.
    params.set("tz", Intl.DateTimeFormat().resolvedOptions().timeZone);
    router.replace(`?${params}`);
  }

  // A username from an old link may no longer exist; still show it, over the "no matches" state.
  const names = shown.user && !usernames.includes(shown.user) ? [shown.user, ...usernames] : usernames;
  const items = [{ value: null, label: "Everyone" }, ...names.map((u) => ({ value: u, label: u }))];
  return (
    // The Nav's glass pill, stretched across the column; stacks on narrow screens.
    <div role="group" aria-label="Filter Videos" className="glass mb-6 flex flex-col gap-1 rounded-3xl p-1.5 text-sm sm:flex-row sm:rounded-full">
      <Segment active={!!shown.user}>
        <Label id="filter-user" className={label}>
          User
        </Label>
        <Select items={items} value={shown.user ?? null} onValueChange={(user) => set({ user: user ?? undefined })}>
          <SelectTrigger aria-labelledby="filter-user" className={`${control} w-full`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {items.map((item) => (
              <SelectItem key={item.label} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Segment>
      <Segment active={!!shown.from}>
        <Label htmlFor="filter-from" className={label}>
          From
        </Label>
        <Input id="filter-from" type="date" className={control} value={shown.from ?? ""} max={shown.to} onChange={(e) => set({ from: e.target.value })} />
      </Segment>
      <Segment active={!!shown.to}>
        <Label htmlFor="filter-to" className={label}>
          To
        </Label>
        <Input id="filter-to" type="date" className={control} value={shown.to ?? ""} min={shown.from} onChange={(e) => set({ to: e.target.value })} />
      </Segment>
    </div>
  );
}

// Fixed width when stacked, so the three controls line up.
const label = "w-10 shrink-0 font-normal text-muted-foreground sm:w-auto";
// Borderless, so the segment's pill is the only shape; the segment shows keyboard focus instead.
const control = "h-8 min-w-0 flex-1 rounded-full border-0 bg-transparent px-0 shadow-none focus-visible:ring-0 dark:bg-transparent";

/** One filter in the bar: hovers like a Nav link and, when set, is filled like the Nav's current page. */
function Segment({ active, children }: { active: boolean; children: React.ReactNode }) {
  return (
    <div
      className={`flex min-w-0 flex-1 items-center gap-3 rounded-full pr-3 pl-4 transition-colors hover:bg-white/50 has-focus-visible:ring-2 has-focus-visible:ring-ring/50 ${active ? "bg-white/60 font-medium" : ""}`}
    >
      {children}
    </div>
  );
}
