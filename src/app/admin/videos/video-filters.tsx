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
    <div className="glass mb-6 flex flex-wrap items-end gap-4 rounded-3xl p-4">
      <div className="flex flex-col gap-2">
        <Label id="filter-user">User</Label>
        <Select items={items} value={shown.user ?? null} onValueChange={(user) => set({ user: user ?? undefined })}>
          <SelectTrigger aria-labelledby="filter-user" className="min-w-40">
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
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="filter-from">From</Label>
        <Input id="filter-from" type="date" value={shown.from ?? ""} max={shown.to} onChange={(e) => set({ from: e.target.value })} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="filter-to">To</Label>
        <Input id="filter-to" type="date" value={shown.to ?? ""} min={shown.from} onChange={(e) => set({ to: e.target.value })} />
      </div>
    </div>
  );
}
