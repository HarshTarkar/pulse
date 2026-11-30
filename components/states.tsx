"use client";

import { InboxIcon, RotateCwIcon, TriangleAlertIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type StateProps = { className?: string };

function StateShell({
  icon,
  title,
  description,
  action,
  role,
  className,
}: StateProps & {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  role: "alert" | "status";
}) {
  return (
    <div
      role={role}
      className={cn(
        "flex min-h-48 flex-1 flex-col items-center justify-center gap-3 p-8 text-center",
        className,
      )}
    >
      <span className="bg-muted flex size-11 items-center justify-center rounded-full">{icon}</span>
      <div>
        <p className="font-medium">{title}</p>
        <p className="text-muted-foreground mt-1 max-w-sm text-sm">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  error,
  onRetry,
  className,
}: StateProps & { title?: string; error: Error; onRetry: () => void }) {
  return (
    <StateShell
      role="alert"
      className={className}
      icon={<TriangleAlertIcon className="text-destructive size-5" aria-hidden />}
      title={title}
      description={error.message}
      action={
        <Button variant="outline" onClick={onRetry}>
          <RotateCwIcon aria-hidden />
          Try again
        </Button>
      }
    />
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  className,
}: StateProps & {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <StateShell
      role="status"
      className={className}
      icon={<InboxIcon className="text-muted-foreground size-5" aria-hidden />}
      title={title}
      description={description}
      action={
        actionLabel && (
          <Button variant="outline" onClick={onAction}>
            {actionLabel}
          </Button>
        )
      }
    />
  );
}
