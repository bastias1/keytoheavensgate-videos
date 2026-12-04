import { Title } from "@/components/title";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";

/** Fallback while a list's data loads; it only shows if the wait passes 200 ms. */
export function ListSpinner({ label }: { label: string }) {
  return (
    <div className="appear-late flex justify-center py-10">
      <Spinner aria-label={label} className="size-6 text-muted-foreground" />
    </div>
  );
}

/**
 * A list that fades under a spinner while a filter or pager inside the same `group` sets `data-pending`.
 * The fade waits 200 ms like `ListSpinner`, so quick loads don't flash.
 */
export function PendingList({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="relative">
      <div className="transition-opacity group-has-data-pending:opacity-40 group-has-data-pending:delay-200">{children}</div>
      <div className="absolute inset-x-0 top-0 hidden group-has-data-pending:block">
        <ListSpinner label={label} />
      </div>
    </div>
  );
}

/** The nav and page title, as shown while a page loads. */
export function PageSkeleton({ width = "max-w-3xl", children }: { width?: string; children?: React.ReactNode }) {
  return (
    <>
      {/* The Nav pill and, from `sm`, the Desktop App pill beside it. */}
      <div className="mx-auto mt-6 flex gap-2">
        <Title />
        <Skeleton className="glass h-11.5 w-72 rounded-full" />
        <Skeleton className="hidden h-11.5 w-36 rounded-full bg-primary/30 sm:block" />
      </div>
      <main aria-busy className={`mx-auto w-full ${width} flex-1 px-4 py-12`}>
        <Skeleton className="h-12 w-56 bg-white/50" />
        {children}
      </main>
    </>
  );
}

/** A frosted card placeholder, the shape of the page's forms. */
export const CardSkeleton = ({ className = "" }: { className?: string }) => <Skeleton className={`glass rounded-3xl ${className}`} />;
