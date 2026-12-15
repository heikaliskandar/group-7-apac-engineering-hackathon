import { CircleHelp, Clock, Reply } from "lucide-react";
import { Card, CardTitle } from "@/components/ui/card";
import { infoRequests } from "@/lib/claims/info-requests";
import type { Audience } from "@/lib/claims/status";
import type { ClaimDetail } from "@/lib/claims/types";
import { formatDateTime } from "@/lib/format";

/** Questions the officer asked and the customer's answers. Hidden when there are none. */
export function InfoRequestsCard({ claim, audience }: { claim: ClaimDetail; audience: Audience }) {
  const requests = infoRequests(claim);
  if (requests.length === 0) return null;

  return (
    <Card aria-labelledby="info-requests-title">
      <CardTitle id="info-requests-title">Questions and answers</CardTitle>
      <ol className="flex flex-col divide-y divide-border">
        {requests.map((request) => (
          <li key={request.id} className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0">
            <p className="flex gap-2.5 font-semibold text-heading">
              <CircleHelp className="mt-1 size-4.5 flex-none" aria-hidden="true" />
              <span className="wrap-anywhere">{request.question}</span>
            </p>
            <p className="pl-7 text-muted">
              Asked by {request.askedBy.name} · {formatDateTime(request.askedAt)}
            </p>
            {request.answer ? (
              <p className="flex gap-2.5">
                <Reply className="mt-1 size-4.5 flex-none text-muted" aria-hidden="true" />
                <span className="wrap-anywhere">
                  <span className="sr-only">Answer: </span>
                  {request.answer.message}
                </span>
              </p>
            ) : (
              <p className="flex gap-2.5 font-semibold text-warning">
                <Clock className="mt-1 size-4.5 flex-none" aria-hidden="true" />
                {audience === "customer"
                  ? "Waiting for your answer"
                  : "Waiting for the customer's answer"}
              </p>
            )}
          </li>
        ))}
      </ol>
    </Card>
  );
}
