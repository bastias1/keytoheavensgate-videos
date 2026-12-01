import { CardSkeleton, ListSpinner, PageSkeleton } from "@/components/loading";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <PageSkeleton>
      <Skeleton className="mt-10 mb-4 h-8 w-24 bg-white/50" />
      <CardSkeleton className="h-28" />
      <ListSpinner label="Loading Users" />
    </PageSkeleton>
  );
}
