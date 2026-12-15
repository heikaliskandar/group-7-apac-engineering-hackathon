import { Badge } from "@/components/ui/badge";
import { PRIORITY_META } from "@/lib/claims/priority";
import { STATUS_META, statusLabel, type Audience } from "@/lib/claims/status";
import type { ClaimStatus, Priority } from "@/lib/claims/types";

/** A claim's status as icon + text + colour, worded for the audience. */
export function StatusBadge({ status, audience }: { status: ClaimStatus; audience: Audience }) {
  const { tone, icon } = STATUS_META[status];
  return (
    <Badge tone={tone} icon={icon}>
      {statusLabel(status, audience)}
    </Badge>
  );
}

/** "High" or "Low" priority as icon + text + colour. Officers only. */
export function PriorityBadge({ priority }: { priority: Priority }) {
  const { label, tone, icon } = PRIORITY_META[priority];
  return (
    <Badge tone={tone} icon={icon}>
      <span>
        {label}
        <span className="sr-only"> priority</span>
      </span>
    </Badge>
  );
}
