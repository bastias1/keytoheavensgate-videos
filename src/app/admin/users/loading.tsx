import { CardSkeleton, ListSpinner } from "@/components/loading";

export default function Loading() {
  return (
    <div aria-busy>
      <CardSkeleton className="h-28" />
      <ListSpinner label="Loading Users" />
    </div>
  );
}
