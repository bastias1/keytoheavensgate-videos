import { CardSkeleton, ListSpinner } from "@/components/loading";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div aria-busy>
      <Skeleton className="ml-auto h-9 w-28 rounded-full bg-primary/30" />
      <CardSkeleton className="mt-4 h-48" />
      <ListSpinner label="Loading Users" />
    </div>
  );
}
