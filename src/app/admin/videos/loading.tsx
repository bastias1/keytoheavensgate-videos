import { CardSkeleton, ListSpinner } from "@/components/loading";

export default function Loading() {
  return (
    <div aria-busy>
      <CardSkeleton className="mb-6 h-24" />
      <ListSpinner label="Loading Videos" />
    </div>
  );
}
