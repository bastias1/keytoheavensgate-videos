"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

/**
 * Previous, page numbers and Next as links that keep `params`; nothing when there's one page.
 * Sets `data-pending` while the next page loads, for `PendingList`.
 */
export function Pager({ page, pages, params = {} }: { page: number; pages: number; params?: Record<string, string> }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  if (pages <= 1) return null;
  const href = (p: number) => `?${new URLSearchParams({ ...params, page: String(p) })}`;
  // A client navigation in a transition; modified clicks (new tab, etc.) stay with the browser.
  const go = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const to = e.currentTarget.href;
    startTransition(() => router.push(to));
  };
  // The first, last and neighbouring pages; gaps become an ellipsis.
  const shown = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  return (
    <Pagination className="mt-6" data-pending={pending || undefined}>
      <PaginationContent>
        {page > 1 && (
          <PaginationItem>
            <PaginationPrevious href={href(page - 1)} onClick={go} />
          </PaginationItem>
        )}
        {shown.map((n, i) => (
          <PaginationItem key={n} className="flex">
            {i > 0 && n - shown[i - 1] > 1 && <PaginationEllipsis />}
            <PaginationLink href={href(n)} isActive={n === page} onClick={go}>
              {n}
            </PaginationLink>
          </PaginationItem>
        ))}
        {page < pages && (
          <PaginationItem>
            <PaginationNext href={href(page + 1)} onClick={go} />
          </PaginationItem>
        )}
      </PaginationContent>
    </Pagination>
  );
}
