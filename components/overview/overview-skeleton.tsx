import { Skeleton } from "@/components/ui/skeleton";

/** Mirrors the real layout's sizes so nothing jumps when data arrives. */
export function OverviewSkeleton() {
  return (
    <div role="status" aria-label="Loading overview" className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-[7.5rem] rounded-xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-[22.5rem] rounded-xl lg:col-span-2" />
        <Skeleton className="h-[22.5rem] rounded-xl" />
        <Skeleton className="h-[24rem] rounded-xl lg:col-span-2" />
        <Skeleton className="h-[24rem] rounded-xl" />
      </div>
    </div>
  );
}
