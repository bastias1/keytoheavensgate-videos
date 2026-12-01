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

/** The nav and page title, as shown while a page loads. */
export function PageSkeleton({ width = "max-w-3xl", children }: { width?: string; children?: React.ReactNode }) {
  return (
    <>
      <Skeleton className="glass mx-auto mt-6 h-10 w-72 rounded-full" />
      <main aria-busy className={`mx-auto w-full ${width} flex-1 px-4 py-12`}>
        <Skeleton className="h-12 w-56 bg-white/50" />
        {children}
      </main>
    </>
  );
}

/** A frosted card placeholder, the shape of the page's forms. */
export const CardSkeleton = ({ className = "" }: { className?: string }) => <Skeleton className={`glass rounded-3xl ${className}`} />;
