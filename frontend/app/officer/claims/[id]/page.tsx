import type { Metadata } from "next";
import { Suspense } from "react";
import { DetailSkeleton } from "@/components/claims/query-state";
import { OfficerClaimDetail } from "@/components/officer/officer-claim-detail";

export const metadata: Metadata = { title: "Claim" };

export default function OfficerClaimPage() {
  // OfficerClaimDetail reads the claim id from the URL, so it needs a Suspense fallback (Cache Components).
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <OfficerClaimDetail />
    </Suspense>
  );
}
