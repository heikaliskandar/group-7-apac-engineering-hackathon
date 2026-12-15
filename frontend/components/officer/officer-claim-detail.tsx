"use client";

import { useParams } from "next/navigation";
import { ClaimDetailsCard } from "@/components/claims/claim-details-card";
import { ClaimTimeline } from "@/components/claims/claim-timeline";
import { DecisionPanel } from "@/components/claims/decision-panel";
import { DocumentViewer } from "@/components/claims/document-viewer";
import { InfoRequestsCard } from "@/components/claims/info-requests-card";
import { DetailSkeleton, ErrorCard } from "@/components/claims/query-state";
import { StatusBadge } from "@/components/claims/claim-badges";
import { PageHeader } from "@/components/layout/page-header";
import { useClaim } from "@/hooks/use-claims";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useUserName } from "@/hooks/use-users";
import { formatReference } from "@/lib/claims/reference";
import { ROUTES } from "@/lib/site";

/**
 * An officer's view of one claim. Left: summary, the customer's answers, documents
 * and the full history. Right: the decision panel, sticky on large screens.
 */
export function OfficerClaimDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: claim, isPending, error, refetch } = useClaim(id);
  const session = useCurrentUser();
  const userName = useUserName();

  if (isPending) return <DetailSkeleton />;
  if (error) return <ErrorCard error={error} onRetry={() => void refetch()} />;

  const reference = formatReference(claim.id);
  const officerId = session.status === "signed-in" ? session.user.id : "";

  return (
    <>
      <PageHeader
        title={`${reference}: ${claim.incidentType}`}
        crumbs={[{ label: "Claims queue", href: ROUTES.officerQueue }, { label: reference }]}
        actions={<StatusBadge status={claim.status} audience="officer" />}
      />

      {/* Phones: details, then the decision, then history. Large screens: decision sticks on the right. */}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-5 lg:col-start-1">
          <ClaimDetailsCard claim={claim} audience="officer" />
          <InfoRequestsCard claim={claim} audience="officer" />
          <DocumentViewer urls={claim.photoUrls} emptyText="The customer hasn't added any files." />
        </div>

        <aside
          aria-label="Decision"
          className="min-w-0 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1"
        >
          <DecisionPanel
            claim={claim}
            officer={{ id: officerId, role: "OFFICER" }}
            officerName={userName}
          />
        </aside>

        <div className="min-w-0 lg:col-start-1">
          <ClaimTimeline claim={claim} audience="officer" />
        </div>
      </div>
    </>
  );
}
