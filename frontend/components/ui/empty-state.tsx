import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** Friendly message for an empty list, with the next thing to do. */
export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
}: {
  icon: LucideIcon;
  title: string;
  children?: ReactNode;
  /** The next step, e.g. a "Report an incident" button. */
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <span className="mb-1 grid size-14 place-items-center rounded-full bg-surface-2 text-muted">
        <Icon className="size-7" aria-hidden="true" />
      </span>
      <h2 className="text-lg">{title}</h2>
      {children && <p className="max-w-md text-muted">{children}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
