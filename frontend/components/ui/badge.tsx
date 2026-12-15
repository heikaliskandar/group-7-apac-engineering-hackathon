import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type BadgeTone = "neutral" | "info" | "strong" | "warning" | "success" | "danger";

const TONES: Record<BadgeTone, string> = {
  neutral: "bg-surface-2 text-muted",
  info: "bg-primary-soft text-primary-strong",
  strong: "bg-heading/8 text-heading",
  warning: "bg-warning/10 text-warning",
  success: "bg-success/10 text-success",
  danger: "bg-danger/10 text-danger",
};

/**
 * Small coloured label, e.g. a claim status. Pass an icon so meaning never relies on colour alone.
 */
export function Badge({
  tone = "neutral",
  icon: Icon,
  children,
}: {
  tone?: BadgeTone;
  icon?: LucideIcon;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm/none font-semibold whitespace-nowrap",
        TONES[tone],
      )}
    >
      {Icon && <Icon className="size-3.5 flex-none" strokeWidth={2.5} aria-hidden="true" />}
      {children}
    </span>
  );
}
