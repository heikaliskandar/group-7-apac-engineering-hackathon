import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const VARIANTS = {
  primary: "bg-ink text-on-ink hover:enabled:bg-ink-hover",
  outline: "border-line bg-surface text-text hover:enabled:border-ink",
  ghost: "text-muted hover:enabled:bg-surface-2 hover:enabled:text-text",
  /** For actions that can't be undone, like rejecting a claim. */
  danger: "bg-danger text-white hover:enabled:opacity-90 dark:text-page",
} as const;

/** Every size is at least 44×44px, the minimum comfortable touch target. */
const SIZES = {
  md: "h-11 px-4.5",
  lg: "h-12 px-6",
  icon: "size-11",
} as const;

export type ButtonVariant = keyof typeof VARIANTS;

export type ButtonProps = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: keyof typeof SIZES;
};

/** Class names for a button, so a Link can look like one too. */
export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: { variant?: ButtonVariant; size?: keyof typeof SIZES; className?: string } = {}) {
  return cn(
    "inline-flex cursor-pointer items-center justify-center gap-2 rounded-control border border-transparent font-semibold whitespace-nowrap transition-colors",
    "disabled:cursor-not-allowed disabled:opacity-55",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

/** The app's button. Defaults to type="button" so it never submits a form by accident. */
export function Button({ variant, size, type = "button", className, ...props }: ButtonProps) {
  return <button type={type} className={buttonClasses({ variant, size, className })} {...props} />;
}
