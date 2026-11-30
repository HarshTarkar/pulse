import { Skeleton } from "@/components/ui/skeleton";

export function CustomerGridSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading customers"
      className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
    >
      {Array.from({ length: 12 }, (_, i) => (
        <Skeleton key={i} className="h-[7.5rem] rounded-xl" />
      ))}
    </div>
  );
}
