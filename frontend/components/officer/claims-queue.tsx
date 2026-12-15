"use client";

import { Clock, FileSearch, Inbox, Search, UserPlus } from "lucide-react";
import { useState } from "react";
import { ClaimList } from "@/components/claims/claim-list";
import { ErrorCard, ListSkeleton } from "@/components/claims/query-state";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { StatTile } from "@/components/ui/stat-tile";
import { useClaims } from "@/hooks/use-claims";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useNow } from "@/hooks/use-now";
import { matchesReference } from "@/lib/claims/reference";
import type { Claim } from "@/lib/claims/types";
import { isStuck, STUCK_AFTER_DAYS } from "@/lib/claims/urgency";
import { isClosed } from "@/lib/claims/workflow";

const STATUS_FILTERS = {
  open: { label: "All open claims", test: (claim: Claim) => !isClosed(claim.status) },
  SUBMITTED: {
    label: "New: needs an officer",
    test: (claim: Claim) => claim.status === "SUBMITTED",
  },
  IN_REVIEW: { label: "In review", test: (claim: Claim) => claim.status === "IN_REVIEW" },
  INFO_REQUESTED: {
    label: "Waiting for the customer",
    test: (claim: Claim) => claim.status === "INFO_REQUESTED",
  },
  closed: {
    label: "Closed (approved or rejected)",
    test: (claim: Claim) => isClosed(claim.status),
  },
  all: { label: "All claims", test: () => true },
} as const;

type StatusFilter = keyof typeof STATUS_FILTERS;

interface Filters {
  search: string;
  status: StatusFilter;
  mineOnly: boolean;
  from: string;
  to: string;
}

const NO_FILTERS: Filters = { search: "", status: "open", mineOnly: false, from: "", to: "" };

/** The officer's work list: claims most urgent first, with filters and search by claim number. */
export function ClaimsQueue() {
  const session = useCurrentUser();
  const now = useNow();
  const { data: claims, isPending, error, refetch } = useClaims();
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const myId = session.status === "signed-in" ? session.user.id : undefined;
  const set = (change: Partial<Filters>) => setFilters((current) => ({ ...current, ...change }));

  const all = claims ?? [];
  const open = all.filter((claim) => !isClosed(claim.status));
  const shown = all.filter((claim) => {
    const submitted = claim.createdAt.slice(0, 10);
    return (
      STATUS_FILTERS[filters.status].test(claim) &&
      (!filters.mineOnly || claim.assignedOfficerId === myId) &&
      (!filters.search.trim() || matchesReference(claim.id, filters.search)) &&
      (!filters.from || submitted >= filters.from) &&
      (!filters.to || submitted <= filters.to)
    );
  });
  const filtered = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS);

  return (
    <>
      <PageHeader title="Claims queue" subtitle="Most urgent first: high priority, then oldest." />

      {isPending ? (
        <ListSkeleton rows={6} />
      ) : error ? (
        <ErrorCard error={error} onRetry={() => void refetch()} />
      ) : (
        <div className="flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatTile icon={Inbox} label="Open claims" value={open.length} />
            <StatTile
              icon={UserPlus}
              label="Need an officer"
              value={open.filter((claim) => claim.status === "SUBMITTED").length}
            />
            <StatTile
              icon={Clock}
              label={`Waiting over ${STUCK_AFTER_DAYS} days`}
              value={now ? open.filter((claim) => isStuck(claim, now)).length : "–"}
              warn={Boolean(now && open.some((claim) => isStuck(claim, now)))}
            />
            <StatTile
              icon={FileSearch}
              label="Assigned to me"
              value={open.filter((claim) => claim.assignedOfficerId === myId).length}
            />
          </div>

          <Card aria-labelledby="queue-title">
            <h2 id="queue-title" className="sr-only">
              Claims
            </h2>
            <form
              role="search"
              aria-label="Filter claims"
              onSubmit={(event) => event.preventDefault()}
              className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_auto]"
            >
              <div className="flex flex-col gap-2">
                <label htmlFor="queue-search" className="font-semibold text-heading">
                  Claim number
                </label>
                <span className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                  <Input
                    id="queue-search"
                    type="search"
                    inputMode="search"
                    placeholder="e.g. CLM-0003"
                    value={filters.search}
                    onChange={(event) => set({ search: event.target.value })}
                    className="pl-11"
                  />
                </span>
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="queue-status" className="font-semibold text-heading">
                  Status
                </label>
                <Select
                  id="queue-status"
                  value={filters.status}
                  onChange={(event) => set({ status: event.target.value as StatusFilter })}
                >
                  {(Object.keys(STATUS_FILTERS) as StatusFilter[]).map((key) => (
                    <option key={key} value={key}>
                      {STATUS_FILTERS[key].label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="queue-from" className="font-semibold text-heading">
                  Submitted from
                </label>
                <Input
                  id="queue-from"
                  type="date"
                  value={filters.from}
                  max={filters.to || undefined}
                  onChange={(event) => set({ from: event.target.value })}
                />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="queue-to" className="font-semibold text-heading">
                  Submitted to
                </label>
                <Input
                  id="queue-to"
                  type="date"
                  value={filters.to}
                  min={filters.from || undefined}
                  onChange={(event) => set({ to: event.target.value })}
                />
              </div>
              <label className="flex min-h-12 cursor-pointer items-center gap-3 self-end rounded-control border border-line px-3.5 has-checked:border-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary">
                <input
                  type="checkbox"
                  checked={filters.mineOnly}
                  onChange={(event) => set({ mineOnly: event.target.checked })}
                  className="size-5 accent-(--app-ink)"
                />
                <span className="font-semibold whitespace-nowrap text-heading">Assigned to me</span>
              </label>
            </form>

            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <p aria-live="polite" className="text-muted">
                Showing {shown.length} of {all.length} claims
              </p>
              {filtered && (
                <Button variant="ghost" onClick={() => setFilters(NO_FILTERS)}>
                  Clear filters
                </Button>
              )}
            </div>

            {all.length === 0 ? (
              <EmptyState icon={Inbox} title="No claims yet">
                New claims show up here as soon as customers send them.
              </EmptyState>
            ) : shown.length === 0 ? (
              <EmptyState
                icon={Search}
                title="No claims match these filters"
                action={
                  <Button variant="outline" onClick={() => setFilters(NO_FILTERS)}>
                    Clear filters
                  </Button>
                }
              >
                Try another claim number or status.
              </EmptyState>
            ) : (
              <ClaimList claims={shown} audience="officer" />
            )}
          </Card>
        </div>
      )}
    </>
  );
}
