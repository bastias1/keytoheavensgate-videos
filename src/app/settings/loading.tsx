import { CardSkeleton, PageSkeleton } from "@/components/loading";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <PageSkeleton width="max-w-sm">
      <Skeleton className="mt-3 mb-8 h-6 w-48 bg-white/50" />
      <CardSkeleton className="h-72" />
      <CardSkeleton className="mt-6 h-64" />
    </PageSkeleton>
  );
}
