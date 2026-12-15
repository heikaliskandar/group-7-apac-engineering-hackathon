import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** Text input with the app's look. 16px text so phones don't zoom in. Set aria-invalid for errors. */
export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-12 w-full min-w-0 rounded-control border border-line bg-surface px-3.5 text-base text-text transition-[border-color]",
        "hover:border-line-strong focus-visible:border-primary aria-invalid:border-danger",
        "read-only:border-dashed read-only:bg-surface-2 read-only:text-muted",
        className,
      )}
      {...props}
    />
  );
}
