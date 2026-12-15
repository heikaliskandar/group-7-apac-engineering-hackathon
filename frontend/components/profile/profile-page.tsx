"use client";

import { CircleCheck, FileSearch, ListChecks } from "lucide-react";
import Link from "next/link";
import { ErrorCard } from "@/components/claims/query-state";
import { PageHeader } from "@/components/layout/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardTitle } from "@/components/ui/card";
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";
import { StatTile } from "@/components/ui/stat-tile";
import { useClaims, useMyClaims } from "@/hooks/use-claims";
import { useNow } from "@/hooks/use-now";
import { useProfile, useUpdateProfile } from "@/hooks/use-profile";
import { isClosed } from "@/lib/claims/workflow";
import { ROUTES } from "@/lib/site";
import { ROLE_LABELS, type Profile } from "@/lib/users/types";
import { ProfileForm } from "./profile-form";
import { ReadOnlyDetails } from "./read-only-details";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** /profile for both roles: the same form, with policy details for customers and workload for officers. */
export function ProfilePage() {
  const profile = useProfile();
  const update = useUpdateProfile();

  return (
    <>
      <PageHeader title="Your profile" />
      {profile.isPending ? (
        <ProfileSkeleton />
      ) : profile.error ? (
        <ErrorCard error={profile.error} onRetry={() => void profile.refetch()} />
      ) : (
        <div className="flex max-w-180 flex-col gap-5">
          <Card className="flex items-center gap-4">
            <Avatar name={profile.data.fullName} size="lg" />
            <div className="flex min-w-0 flex-col items-start gap-1.5">
              <h2 className="text-xl wrap-anywhere">{profile.data.fullName}</h2>
              <Badge tone={profile.data.role === "OFFICER" ? "strong" : "neutral"}>
                {ROLE_LABELS[profile.data.role]}
              </Badge>
            </div>
          </Card>

          {profile.data.role === "CUSTOMER" ? (
            <CustomerStats />
          ) : (
            <OfficerStats officerId={profile.data.id} />
          )}

          <Card aria-labelledby="details-title">
            <CardTitle id="details-title">Your details</CardTitle>
            <ProfileForm
              key={profile.data.id}
              profile={profile.data}
              onSave={(values) => update.mutateAsync(values)}
            />
          </Card>

          <Card aria-labelledby="fixed-title">
            <CardTitle id="fixed-title">
              {profile.data.role === "CUSTOMER" ? "Your policy and car" : "Your role"}
            </CardTitle>
            <FixedDetails profile={profile.data} />
          </Card>
        </div>
      )}
    </>
  );
}

function FixedDetails({ profile }: { profile: Profile }) {
  if (profile.role === "CUSTOMER") {
    return (
      <ReadOnlyDetails
        items={[
          { label: "Policy number", value: profile.policyNumber },
          { label: "Number plate", value: profile.vehiclePlate },
          { label: "Car", value: profile.vehicleModel },
          { label: "Address on the policy", value: profile.address },
          { label: "Username", value: profile.username },
        ]}
        note="To change your policy, car or address, please call us. We need to check these details first."
      />
    );
  }
  return (
    <ReadOnlyDetails
      items={[
        { label: "Role", value: ROLE_LABELS[profile.role] },
        { label: "Team", value: profile.team },
        { label: "Username", value: profile.username },
      ]}
      note="Your role and team are set by your team lead."
    />
  );
}

function CustomerStats() {
  const claims = useMyClaims();
  const count = claims.data?.length;
  const open = claims.data?.filter((claim) => !isClosed(claim.status)).length;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Link href={ROUTES.myClaims} className="rounded-card">
        <StatTile icon={ListChecks} label="My claims" value={count ?? "–"} />
      </Link>
      <StatTile icon={FileSearch} label="Still open" value={open ?? "–"} />
    </div>
  );
}

function OfficerStats({ officerId }: { officerId: string }) {
  const claims = useClaims();
  const now = useNow();
  const mine = (claims.data ?? []).filter((claim) => claim.assignedOfficerId === officerId);
  const openMine = mine.filter((claim) => !isClosed(claim.status)).length;
  const closedThisWeek = now
    ? mine.filter(
        (claim) =>
          isClosed(claim.status) && now.getTime() - new Date(claim.updatedAt).getTime() < WEEK_MS,
      ).length
    : undefined;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <StatTile
        icon={FileSearch}
        label="Open claims assigned to you"
        value={claims.data ? openMine : "–"}
      />
      <StatTile
        icon={CircleCheck}
        label="Closed by you in the last 7 days"
        value={claims.data && closedThisWeek !== undefined ? closedThisWeek : "–"}
      />
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <SkeletonGroup label="Loading your profile…" className="flex max-w-180 flex-col gap-5">
      <Card className="flex items-center gap-4">
        <Skeleton className="size-16 rounded-full" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
      </Card>
      <Card className="flex flex-col gap-4">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </Card>
    </SkeletonGroup>
  );
}
