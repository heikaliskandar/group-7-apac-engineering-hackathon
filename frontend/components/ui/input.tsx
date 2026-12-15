import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** Text input with the app's look. Set aria-invalid to show the error border. */
export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-11 w-full rounded-control border border-line bg-surface px-3 text-[15px] text-text transition-[border-color,box-shadow] outline-none",
        "hover:border-line-strong focus-visible:border-primary aria-invalid:border-danger",
        className,
      )}
      {...props}
    />
  );
}
