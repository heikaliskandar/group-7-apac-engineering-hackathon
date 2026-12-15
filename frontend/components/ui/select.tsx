import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** Native select with the app's look: keyboard and screen-reader support come from the browser. */
export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <span className={cn("relative block", className)}>
      <select
        className="h-12 w-full cursor-pointer appearance-none rounded-control border border-line bg-surface pr-10 pl-3.5 text-base text-text hover:border-line-strong focus-visible:border-primary"
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-3.5 size-5 -translate-y-1/2 text-muted"
        aria-hidden="true"
      />
    </span>
  );
}
