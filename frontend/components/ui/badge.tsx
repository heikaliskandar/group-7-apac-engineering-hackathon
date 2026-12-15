import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type BadgeTone = "neutral" | "info" | "strong" | "warning" | "success" | "danger";

const TONES: Record<BadgeTone, string> = {
  neutral: "bg-surface-2 text-muted ring-line",
  info: "bg-primary-soft text-primary-strong ring-primary/30",
  strong: "bg-heading/8 text-heading ring-heading/20",
  warning: "bg-warning/12 text-warning ring-warning/35",
  success: "bg-success/12 text-success ring-success/35",
  danger: "bg-danger/12 text-danger ring-danger/35",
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
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm/none font-semibold whitespace-nowrap ring-1 ring-inset",
        TONES[tone],
      )}
    >
      {Icon && <Icon className="size-4 flex-none" aria-hidden="true" />}
      {children}
    </span>
  );
}
