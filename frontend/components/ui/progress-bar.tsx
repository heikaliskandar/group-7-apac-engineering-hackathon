import { cn } from "@/lib/cn";

/** A horizontal progress bar (0–100) with an accessible name, e.g. "Uploading bumper.jpg". */
export function ProgressBar({
  value,
  label,
  tone = "primary",
}: {
  value: number;
  label: string;
  tone?: "primary" | "success" | "danger";
}) {
  const percent = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="h-2 w-full overflow-hidden rounded-full bg-surface-2 ring-1 ring-border ring-inset"
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-200",
          tone === "primary" && "bg-primary",
          tone === "success" && "bg-success",
          tone === "danger" && "bg-danger",
        )}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
