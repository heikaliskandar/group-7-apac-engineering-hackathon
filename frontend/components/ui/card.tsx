import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

/** White rounded panel: the main container on every page. */
export function Card({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "min-w-0 rounded-card bg-surface px-4 py-5 shadow-card sm:px-6 sm:py-6",
        className,
      )}
      {...props}
    />
  );
}

/** Card heading, with optional content (e.g. a count or button) on the right. */
export function CardTitle({
  children,
  aside,
  id,
}: {
  children: ReactNode;
  aside?: ReactNode;
  id?: string;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2 id={id} className="text-lg">
        {children}
      </h2>
      {aside}
    </div>
  );
}
