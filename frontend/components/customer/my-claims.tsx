"use client";

import { ArrowRight, Inbox, MessageCircleQuestion, Plus } from "lucide-react";
import Link from "next/link";
import { ClaimList } from "@/components/claims/claim-list";
import { ErrorCard, ListSkeleton } from "@/components/claims/query-state";
import { PageHeader } from "@/components/layout/page-header";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { useMyClaims } from "@/hooks/use-claims";
import { formatReference } from "@/lib/claims/reference";
import type { Claim } from "@/lib/claims/types";
import { isClosed } from "@/lib/claims/workflow";
import { ROUTES } from "@/lib/site";

const reportLink = (
  <Link href={ROUTES.newClaim} className={buttonClasses()}>
    <Plus className="size-5" aria-hidden="true" />
    Report an incident
  </Link>
);

/** "2 open · 1 needs your answer": the page at a glance. */
function summary(claims: Claim[]): string {
  const open = claims.filter((claim) => !isClosed(claim.status)).length;
  const waiting = claims.filter((claim) => claim.status === "INFO_REQUESTED").length;
  const parts = [`${open} open`, `${claims.length - open} closed`];
  if (waiting > 0) parts.push(`${waiting} ${waiting === 1 ? "needs" : "need"} your answer`);
  return parts.join(" · ");
}

/** The signed-in customer's claims: anything waiting on them first, then open, then closed. */
export function MyClaims() {
  const { data: claims, isPending, error, refetch } = useMyClaims();
  const hasClaims = Boolean(claims && claims.length > 0);

  return (
    <>
      <PageHeader
        title="My claims"
        subtitle={claims && hasClaims ? summary(claims) : undefined}
        actions={hasClaims ? reportLink : undefined}
      />

      {isPending ? (
        <ListSkeleton />
      ) : error ? (
        <ErrorCard error={error} onRetry={() => void refetch()} />
      ) : claims.length === 0 ? (
        <Card>
          <EmptyState icon={Inbox} title="No claims yet" action={reportLink}>
            Had an accident or found damage on your car? Report it here and follow your claim step
            by step.
          </EmptyState>
        </Card>
      ) : (
        <div className="flex flex-col gap-6">
          {claims
            .filter((claim) => claim.status === "INFO_REQUESTED")
            .map((claim) => (
              <AnswerNeeded key={claim.id} claim={claim} />
            ))}
          <ClaimGroup title="Open" claims={claims.filter((claim) => !isClosed(claim.status))} />
          <ClaimGroup title="Closed" claims={claims.filter((claim) => isClosed(claim.status))} />
        </div>
      )}
    </>
  );
}

/** One task for the customer, with the button that does it. */
function AnswerNeeded({ claim }: { claim: Claim }) {
  return (
    <section
      aria-label="Waiting for your answer"
      className="flex flex-col gap-4 rounded-card bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:px-6"
    >
      <div className="flex min-w-0 flex-1 items-start gap-4 sm:items-center">
        <span className="grid size-10 flex-none place-items-center rounded-control bg-warning/10 text-warning">
          <MessageCircleQuestion className="size-5" aria-hidden="true" />
        </span>
        <p className="min-w-0 flex-1">
          <strong className="block text-heading">We have a question about your claim</strong>
          <span className="text-muted">
            {claim.incidentType} ·{" "}
            <span className="whitespace-nowrap">{formatReference(claim.id)}</span>. Answer it so we
            can keep going.
          </span>
        </p>
      </div>
      <Link
        href={ROUTES.claim(claim.id)}
        className={buttonClasses({ className: "w-full sm:w-auto" })}
      >
        Answer now
        <ArrowRight className="size-5" aria-hidden="true" />
      </Link>
    </section>
  );
}

function ClaimGroup({ title, claims }: { title: string; claims: Claim[] }) {
  if (claims.length === 0) return null;
  const id = `claims-${title.toLowerCase()}`;
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="flex items-center gap-2 px-1 text-base">
        {title}
        <span className="rounded-md bg-surface px-1.5 text-sm text-muted tabular-nums shadow-card">
          {claims.length}
        </span>
      </h2>
      <div className="overflow-hidden rounded-card bg-surface shadow-card">
        <ClaimList claims={claims} audience="customer" />
      </div>
    </section>
  );
}
