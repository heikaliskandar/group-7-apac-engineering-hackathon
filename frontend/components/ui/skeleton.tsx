import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Grey placeholder block shown while content loads. Decorative: wrap a group in SkeletonGroup. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("block animate-pulse rounded-control bg-surface-2 dark:bg-border", className)}
    />
  );
}

/** A loading area: announces "Loading…" once to screen readers, and shows the placeholders. */
export function SkeletonGroup({
  label = "Loading…",
  className,
  children,
}: {
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
