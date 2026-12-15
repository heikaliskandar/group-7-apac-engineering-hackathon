import type { Metadata } from "next";
import { Suspense } from "react";
import { DetailSkeleton } from "@/components/claims/query-state";
import { ClaimTracker } from "@/components/customer/claim-tracker";

export const metadata: Metadata = { title: "Claim" };

export default function ClaimTrackerPage() {
  // ClaimTracker reads the claim id from the URL, so it needs a Suspense fallback (Cache Components).
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <ClaimTracker />
    </Suspense>
  );
}
