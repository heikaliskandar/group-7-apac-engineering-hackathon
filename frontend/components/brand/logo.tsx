import { cn } from "@/lib/cn";

/**
 * "Claims | Express" wordmark. Sizes with the surrounding font size (em units),
 * so set text-xl / text-2xl on the parent or via className.
 * `onDark` (default) is for dark backgrounds like the hero and sidebar; `onLight` for the top bar.
 */
export function Logo({
  className,
  variant = "onDark",
}: {
  className?: string;
  variant?: "onDark" | "onLight";
}) {
  return (
    <span className={cn("inline-flex items-center gap-[0.5em] leading-none", className)}>
      <ShieldMark
        className="h-[1.1em] w-auto"
        tickColor={variant === "onDark" ? "#0b0b0d" : "var(--app-surface)"}
      />
      <span className="font-extrabold tracking-tight">Claims</span>
      <span className="border-l border-current pl-[0.6em] text-[0.6em] font-semibold tracking-wide opacity-75">
        Express
      </span>
    </span>
  );
}

/** Shield in the text colour with a tick cut out in the background colour. */
function ShieldMark({ className, tickColor }: { className?: string; tickColor: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <path d="M32 6 54 14.5v14.5c0 14-9.3 25-22 29-12.7-4-22-15-22-29V14.5z" fill="currentColor" />
      <path
        d="m22.5 32 7 7 12-13"
        fill="none"
        stroke={tickColor}
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
