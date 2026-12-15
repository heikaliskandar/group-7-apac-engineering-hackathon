import { Card, CardTitle } from "@/components/ui/card";
import { STATUS_META, statusLabel, type Audience } from "@/lib/claims/status";
import type { ClaimDetail } from "@/lib/claims/types";
import { formatDateTime } from "@/lib/format";

/** Every status change, newest first: what changed, who did it, when and why. */
export function ClaimTimeline({ claim, audience }: { claim: ClaimDetail; audience: Audience }) {
  const newestFirst = [...claim.history].reverse();

  return (
    <Card aria-labelledby="timeline-title">
      <CardTitle id="timeline-title">History</CardTitle>
      <ol className="flex flex-col">
        {newestFirst.map((entry, index) => {
          const { icon: Icon } = STATUS_META[entry.toStatus];
          const who =
            audience === "customer" && entry.actor.id === claim.customerId
              ? "You"
              : entry.actor.name;
          return (
            <li key={entry.id} className="relative flex gap-3 pb-5 last:pb-0">
              {index < newestFirst.length - 1 && (
                <span
                  aria-hidden="true"
                  className="absolute top-10 bottom-1 left-4.5 w-0.5 bg-border"
                />
              )}
              <span className="grid size-9 flex-none place-items-center rounded-full bg-surface-2 text-heading ring-1 ring-border">
                <Icon className="size-4.5" aria-hidden="true" />
              </span>
              <div className="flex min-w-0 flex-col pt-1">
                <strong className="text-heading">{statusLabel(entry.toStatus, audience)}</strong>
                <span className="text-muted">
                  {who} · <time dateTime={entry.createdAt}>{formatDateTime(entry.createdAt)}</time>
                </span>
                {entry.reason && <p className="mt-1 wrap-anywhere">{entry.reason}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
