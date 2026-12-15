import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

/** Multi-line text input with the app's look. Set aria-invalid to show the error border. */
export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "min-h-32 w-full resize-y rounded-control border border-line bg-surface px-3.5 py-3 text-base/normal text-text transition-[border-color]",
        "hover:border-line-strong focus-visible:border-primary aria-invalid:border-danger",
        className,
      )}
      {...props}
    />
  );
}
