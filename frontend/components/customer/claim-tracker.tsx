"use client";

import { useParams } from "next/navigation";
import { ClaimDetailsCard } from "@/components/claims/claim-details-card";
import { ClaimTimeline } from "@/components/claims/claim-timeline";
import { DocumentViewer } from "@/components/claims/document-viewer";
import { InfoRequestsCard } from "@/components/claims/info-requests-card";
import { DetailSkeleton, ErrorCard } from "@/components/claims/query-state";
import { ReplyForm } from "@/components/claims/reply-form";
import { StatusCard } from "@/components/claims/status-card";
import { StatusTracker } from "@/components/claims/status-tracker";
import { WithdrawClaim } from "@/components/claims/withdraw-claim";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { useClaim } from "@/hooks/use-claims";
import { formatReference } from "@/lib/claims/reference";
import { isClosed } from "@/lib/claims/workflow";
import { ROUTES } from "@/lib/site";

/** The customer's "parcel tracker" for one claim: where it is, and the one thing to do next. */
export function ClaimTracker() {
  const { id } = useParams<{ id: string }>();
  const { data: claim, isPending, error, refetch } = useClaim(id);

  if (isPending) return <DetailSkeleton />;
  if (error) return <ErrorCard error={error} onRetry={() => void refetch()} />;

  const reference = formatReference(claim.id);
  return (
    <>
      <PageHeader
        title={claim.incidentType}
        subtitle={`Claim ${reference}`}
        crumbs={[{ label: "My claims", href: ROUTES.myClaims }, { label: reference }]}
      />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card aria-label="Claim progress">
            <StatusTracker claim={claim} />
          </Card>
          {claim.status === "INFO_REQUESTED" && <ReplyForm claim={claim} />}
          <ClaimDetailsCard claim={claim} audience="customer" />
          <DocumentViewer
            urls={claim.photoUrls}
            emptyText="You didn't add any photos or documents."
          />
          <InfoRequestsCard claim={claim} audience="customer" />
        </div>

        <aside aria-label="Status and history" className="flex min-w-0 flex-col gap-5">
          <StatusCard claim={claim} audience="customer" />
          <ClaimTimeline claim={claim} audience="customer" />
          {!isClosed(claim.status) && <WithdrawClaim claim={claim} />}
        </aside>
      </div>
    </>
  );
}
