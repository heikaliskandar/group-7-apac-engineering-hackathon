import { Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { Card, CardTitle } from "@/components/ui/card";
import { DAMAGE_SEVERITY_LABELS, priorityReasons } from "@/lib/claims/priority";
import type { Audience } from "@/lib/claims/status";
import type { Claim } from "@/lib/claims/types";
import { formatDateTime } from "@/lib/format";
import { PriorityBadge } from "./claim-badges";

/**
 * What happened, and the customer's answers to the safety questions.
 * Officers also see the priority (and why), the AI summary and the contact details.
 */
export function ClaimDetailsCard({ claim, audience }: { claim: Claim; audience: Audience }) {
  const isOfficer = audience === "officer";
  const reasons = priorityReasons(claim);

  return (
    <Card aria-labelledby="claim-details-title">
      <CardTitle id="claim-details-title">{isOfficer ? "Summary" : "What you told us"}</CardTitle>

      {isOfficer && (
        <div className="mb-5 flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <PriorityBadge priority={claim.priority} />
            <span className="text-muted">
              {reasons.length > 0 ? reasons.join(" · ") : "No injuries, drivable, damage not major"}
            </span>
          </div>
          {claim.aiSummary && (
            <p className="flex gap-2.5 rounded-control bg-primary-soft px-3.5 py-3">
              <Sparkles
                className="mt-1 size-4.5 flex-none text-primary-strong"
                aria-hidden="true"
              />
              <span>
                <strong>AI summary: </strong>
                {claim.aiSummary}
              </span>
            </p>
          )}
        </div>
      )}

      <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <Detail label="What happened">{claim.incidentType}</Detail>
        <Detail label="When">{formatDateTime(claim.incidentDate)}</Detail>
        <Detail label="Where">{claim.location}</Detail>
        <Detail label="How bad is the damage">
          {DAMAGE_SEVERITY_LABELS[claim.damageSeverity].split(":")[0]}
        </Detail>
        <Detail label="Was anyone hurt">{claim.anyoneInjured ? "Yes" : "No"}</Detail>
        <Detail label="Can the car be driven">{claim.carDrivable ? "Yes" : "No"}</Detail>
        {isOfficer && (
          <>
            <Detail label="Customer">
              {claim.contactName ?? "—"}
              {claim.contactPhone && <span className="block text-muted">{claim.contactPhone}</span>}
              {claim.contactEmail && <span className="block text-muted">{claim.contactEmail}</span>}
            </Detail>
            <Detail label="Policy and car">
              {claim.policyNumber ?? "—"}
              {claim.vehiclePlate && <span className="block text-muted">{claim.vehiclePlate}</span>}
            </Detail>
          </>
        )}
      </dl>

      <h3 className="mt-6 mb-1.5 text-base">In {isOfficer ? "the customer's" : "your"} words</h3>
      <p className="wrap-anywhere whitespace-pre-wrap">{claim.description}</p>
    </Card>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold wrap-anywhere text-heading">{children}</dd>
    </div>
  );
}
