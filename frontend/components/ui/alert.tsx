import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type AlertTone = "info" | "success" | "warning" | "danger";

const TONES: Record<AlertTone, { icon: LucideIcon; className: string }> = {
  info: { icon: Info, className: "border-primary/40 bg-primary-soft text-text" },
  success: { icon: CircleCheck, className: "border-success/40 bg-success/10 text-text" },
  warning: { icon: TriangleAlert, className: "border-warning/40 bg-warning/10 text-text" },
  danger: { icon: CircleAlert, className: "border-danger/40 bg-danger/10 text-text" },
};

const ICON_COLOUR: Record<AlertTone, string> = {
  info: "text-primary-strong",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
};

/**
 * A message box with an icon. Errors use role="alert" (read out at once);
 * other tones use role="status" (read out politely).
 */
export function Alert({
  tone = "info",
  title,
  action,
  children,
  className,
}: {
  tone?: AlertTone;
  title?: string;
  /** Optional button or link, e.g. "Try again". */
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const { icon: Icon, className: toneClass } = TONES[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn("flex gap-3 rounded-control border px-4 py-3", toneClass, className)}
    >
      <Icon className={cn("mt-0.5 size-5 flex-none", ICON_COLOUR[tone])} aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {title && <strong className="text-heading">{title}</strong>}
        {children && <div className="wrap-anywhere">{children}</div>}
        {action && <div className="mt-1">{action}</div>}
      </div>
    </div>
  );
}
