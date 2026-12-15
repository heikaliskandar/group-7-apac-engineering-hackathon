import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const VARIANTS = {
  primary: "bg-ink text-on-ink hover:enabled:bg-ink-hover",
  outline: "border-line bg-surface text-text hover:enabled:border-ink",
  ghost: "text-muted hover:enabled:bg-surface-2 hover:enabled:text-text",
} as const;

const SIZES = {
  md: "h-10 px-4.5",
  lg: "h-11 px-4.5 text-[15px]",
  icon: "size-10",
} as const;

export type ButtonProps = ComponentProps<"button"> & {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
};

export function Button({
  variant = "primary",
  size = "md",
  type = "button",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-control border border-transparent font-semibold whitespace-nowrap transition-colors",
        "disabled:cursor-not-allowed disabled:opacity-55",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
}
