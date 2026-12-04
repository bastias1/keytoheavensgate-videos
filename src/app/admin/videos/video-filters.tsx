"use client";

import { CalendarIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Filters = { user?: string; from?: string; to?: string };

/** User and upload-day filters that apply on change, kept in the URL. Sets `data-pending` while results load, for `PendingList`. */
export function VideoFilters({ usernames, current }: { usernames: string[]; current: Filters }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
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
    startTransition(() => router.replace(`?${params}`));
  }

  // A username from an old link may no longer exist; still show it, over the "no matches" state.
  const names = shown.user && !usernames.includes(shown.user) ? [shown.user, ...usernames] : usernames;
  const items = [{ value: null, label: "Everyone" }, ...names.map((u) => ({ value: u, label: u }))];
  return (
    // The Nav's glass pill, stretched across the column; stacks on narrow screens.
    <div role="group" aria-label="Filter Videos" data-pending={pending || undefined} className="glass mb-6 flex flex-col gap-1 rounded-3xl p-1.5 text-sm sm:flex-row sm:rounded-full">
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
      <DateFilter name="from" label="From" value={shown.from} other={toDate(shown.to)} disabled={(d) => d > toDate(shown.to)!} onChange={(from) => set({ from })} />
      <DateFilter name="to" label="To" value={shown.to} other={toDate(shown.from)} disabled={(d) => d < toDate(shown.from)!} onChange={(to) => set({ to })} />
    </div>
  );
}

/** A `YYYY-MM-DD` day as local midnight, or undefined. */
function toDate(day?: string) {
  const [y, m, d] = (day ?? "").split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d) : undefined;
}
const toDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

type DateFilterProps = {
  name: string;
  label: string;
  value?: string;
  /** The other end of the range: the calendar opens on its month when this one is empty. */
  other?: Date;
  /** Days that can't be picked, so From never falls after To. A comparison with undefined is false. */
  disabled: (day: Date) => boolean;
  onChange: (day: string | undefined) => void;
};

/** A day filter: the Segment opens a calendar in the site's glass look. */
function DateFilter({ name, label: text, value, other, disabled, onChange }: DateFilterProps) {
  const [open, setOpen] = useState(false);
  const date = toDate(value);
  const id = `filter-${name}`;
  return (
    <Segment active={!!date}>
      <Label id={`${id}-label`} htmlFor={id} className={label}>
        {text}
      </Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          id={id}
          aria-labelledby={`${id}-label ${id}-value`}
          className={`${control} flex cursor-pointer items-center justify-between gap-2 text-left outline-none ${date ? "" : "text-muted-foreground"}`}
        >
          {/* The browser's locale, which may differ from the server's. */}
          <span id={`${id}-value`} suppressHydrationWarning>
            {date ? date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "Any day"}
          </span>
          <CalendarIcon className="size-4 shrink-0 text-muted-foreground" />
        </PopoverTrigger>
        <PopoverContent align="start" sideOffset={10} className="glass w-auto gap-0 rounded-3xl bg-white/80 p-2 ring-0">
          <Calendar
            mode="single"
            autoFocus
            selected={date}
            defaultMonth={date ?? other}
            disabled={disabled}
            onSelect={(picked) => {
              onChange(picked && toDay(picked));
              setOpen(false);
            }}
            className="bg-transparent [--cell-radius:9999px] [--cell-size:--spacing(9)]"
          />
          {date && (
            <Button
              variant="ghost"
              size="sm"
              className="mx-2 mb-1 self-end rounded-full"
              onClick={() => {
                onChange(undefined);
                setOpen(false);
              }}
            >
              Clear {text.toLowerCase()} date
            </Button>
          )}
        </PopoverContent>
      </Popover>
    </Segment>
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
