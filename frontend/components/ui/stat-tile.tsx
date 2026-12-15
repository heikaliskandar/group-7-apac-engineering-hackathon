import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { Card } from "./card";

/** A number with a label and icon, for dashboards. `warn` highlights numbers that need attention. */
export function StatTile({
  icon: Icon,
  label,
  value,
  warn = false,
}: {
  icon: LucideIcon;
  label: string;
  value: number | string;
  warn?: boolean;
}) {
  return (
    <Card className="flex items-center gap-4">
      <span
        className={cn(
          "grid size-12 flex-none place-items-center rounded-control",
          warn ? "bg-warning/12 text-warning" : "bg-primary-soft text-primary-strong",
        )}
      >
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <p className="flex flex-col">
        <span className="text-2xl/tight font-semibold text-heading tabular-nums">{value}</span>
        <span className="text-muted">{label}</span>
      </p>
    </Card>
  );
}
