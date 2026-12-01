import { CardSkeleton, ListSpinner, PageSkeleton } from "@/components/loading";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <PageSkeleton>
      <Skeleton className="mt-3 h-6 w-48 bg-white/50" />
      <CardSkeleton className="mt-10 h-48" />
      <div className="mt-10">
        <ListSpinner label="Loading your Videos" />
      </div>
    </PageSkeleton>
  );
}
