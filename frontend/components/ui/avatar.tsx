import { cn } from "@/lib/cn";

const SIZES = {
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-16 text-xl",
} as const;

/** Round badge with a person's initials, e.g. "Sam Tan" → "ST". Decorative: show the name next to it. */
export function Avatar({ name, size = "md" }: { name: string; size?: keyof typeof SIZES }) {
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-grid flex-none place-items-center rounded-full bg-primary-soft font-semibold text-primary-strong",
        SIZES[size],
      )}
    >
      {initials}
    </span>
  );
}
