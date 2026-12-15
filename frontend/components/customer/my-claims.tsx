"use client";

import { Inbox, Plus } from "lucide-react";
import Link from "next/link";
import { ClaimList } from "@/components/claims/claim-list";
import { ErrorCard, ListSkeleton } from "@/components/claims/query-state";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { useMyClaims } from "@/hooks/use-claims";
import { formatReference } from "@/lib/claims/reference";
import { ROUTES } from "@/lib/site";

const reportLink = (
  <Link href={ROUTES.newClaim} className={buttonClasses({ size: "lg" })}>
    <Plus className="size-5" aria-hidden="true" />
    Report an incident
  </Link>
);

/** The signed-in customer's claims, newest first, with anything that needs their answer on top. */
export function MyClaims() {
  const { data: claims, isPending, error, refetch } = useMyClaims();
  const needAnswer = claims?.filter((claim) => claim.status === "INFO_REQUESTED") ?? [];

  return (
    <>
      <PageHeader
        title="My claims"
        actions={claims && claims.length > 0 ? reportLink : undefined}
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
        <div className="flex flex-col gap-5">
          {needAnswer.length > 0 && (
            <Alert tone="warning" title="We need your answer">
              Please answer our question on{" "}
              {needAnswer.map((claim, index) => (
                <span key={claim.id}>
                  {index > 0 && ", "}
                  <Link
                    href={ROUTES.claim(claim.id)}
                    className="font-semibold underline underline-offset-4"
                  >
                    {claim.incidentType} ({formatReference(claim.id)})
                  </Link>
                </span>
              ))}{" "}
              so we can keep going.
            </Alert>
          )}
          <Card aria-label="Your claims">
            <ClaimList claims={claims} audience="customer" />
          </Card>
        </div>
      )}
    </>
  );
}
