"use client";

import { ErrorState } from "@/components/states";

// Catches rendering errors in any dashboard page; the layout stays usable.
export default function DashboardError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return <ErrorState title="This page crashed" error={error} onRetry={retry} />;
}
