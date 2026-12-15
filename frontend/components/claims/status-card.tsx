import { Card } from "@/components/ui/card";
import { officerStatusLine, STATUS_META, type Audience } from "@/lib/claims/status";
import type { ClaimDetail } from "@/lib/claims/types";
import { isClosed } from "@/lib/claims/workflow";
import { formatDateTime } from "@/lib/format";
import { StatusBadge } from "./claim-badges";

/** Current status, what it means for this person, and the decision with its reason once made. */
export function StatusCard({
  claim,
  audience,
  myId,
}: {
  claim: ClaimDetail;
  audience: Audience;
  /** The signed-in officer, for "assigned to you". */
  myId?: string;
}) {
  const decision = isClosed(claim.status) ? claim.history.at(-1) : undefined;

  return (
    <Card aria-label="Status" className="flex flex-col items-start gap-3">
      <StatusBadge status={claim.status} audience={audience} />
      <p>
        {audience === "customer"
          ? STATUS_META[claim.status].customerMessage
          : officerStatusLine(claim, myId)}
      </p>

      {decision?.reason && (
        <div className="w-full border-t border-border pt-3">
          <h2 className="text-base">{audience === "customer" ? "Why" : "Reason given"}</h2>
          <p className="wrap-anywhere">{decision.reason}</p>
          <p className="text-muted">
            {decision.actor.name} · {formatDateTime(decision.createdAt)}
          </p>
        </div>
      )}
    </Card>
  );
}
