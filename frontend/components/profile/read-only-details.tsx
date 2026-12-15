import { Lock } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Details the person can see but not change here (e.g. their policy number).
 * Drawn differently from inputs: grey, dashed and with a lock, so nobody tries to edit them.
 */
export function ReadOnlyDetails({
  items,
  note,
}: {
  items: ReadonlyArray<{ label: string; value: ReactNode }>;
  /** How to get them changed, e.g. "Call us to update your policy". */
  note: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      <dl className="grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <div
            key={item.label}
            className="min-w-0 rounded-control border border-dashed border-line bg-surface-2 px-3.5 py-3"
          >
            <dt className="flex items-center gap-1.5 text-muted">
              <Lock className="size-4" aria-hidden="true" />
              {item.label}
            </dt>
            <dd className="font-semibold wrap-anywhere text-heading">{item.value || "—"}</dd>
          </div>
        ))}
      </dl>
      <p className="text-muted">{note}</p>
    </div>
  );
}
