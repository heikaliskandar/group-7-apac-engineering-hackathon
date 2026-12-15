"use client";

import { Search, Users } from "lucide-react";
import { useState } from "react";
import { ErrorCard, ListSkeleton } from "@/components/claims/query-state";
import { PageHeader } from "@/components/layout/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { TabPanel, Tabs } from "@/components/ui/tabs";
import { useClaims } from "@/hooks/use-claims";
import { useUsers } from "@/hooks/use-users";
import type { Claim } from "@/lib/claims/types";
import { isClosed } from "@/lib/claims/workflow";
import { ROLE_LABELS, type Profile, type Role } from "@/lib/users/types";

type RoleFilter = "ALL" | Role;

/** Open claims a user is involved in: as the customer, or as the assigned officer. */
function openClaimsFor(user: Profile, claims: Claim[]): number {
  return claims.filter(
    (claim) =>
      !isClosed(claim.status) &&
      (user.role === "CUSTOMER"
        ? claim.customerId === user.id
        : claim.assignedOfficerId === user.id),
  ).length;
}

/** Everyone in the system, with how many open claims each person has (officer workload). */
export function UsersDirectory() {
  const users = useUsers();
  const claims = useClaims();
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [search, setSearch] = useState("");

  const header = <PageHeader title="Users" />;
  if (users.isPending || claims.isPending)
    return (
      <>
        {header}
        <ListSkeleton label="Loading users…" />
      </>
    );
  if (users.error || claims.error)
    return (
      <>
        {header}
        <ErrorCard
          error={users.error ?? claims.error}
          onRetry={() => {
            void users.refetch();
            void claims.refetch();
          }}
        />
      </>
    );

  const term = search.trim().toLowerCase();
  const shown = users.data.filter(
    (user) =>
      (roleFilter === "ALL" || user.role === roleFilter) &&
      (!term || `${user.fullName} ${user.email} ${user.username}`.toLowerCase().includes(term)),
  );
  const countFor = (role: RoleFilter) =>
    users.data.filter((user) => role === "ALL" || user.role === role).length;

  return (
    <>
      {header}
      <Card>
        <Tabs
          id="user-roles"
          label="Filter by role"
          value={roleFilter}
          onChange={setRoleFilter}
          options={[
            { value: "ALL", label: "Everyone", count: countFor("ALL") },
            { value: "OFFICER", label: "Claims officers", count: countFor("OFFICER") },
            { value: "CUSTOMER", label: "Customers", count: countFor("CUSTOMER") },
          ]}
        />

        <label className="relative mb-4 block max-w-90">
          <span className="sr-only">Search by name or email</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <Input
            type="search"
            placeholder="Search by name or email"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="pl-11"
          />
        </label>

        <TabPanel id="user-roles" value={roleFilter}>
          {shown.length === 0 ? (
            <EmptyState icon={Users} title="No one matches your search">
              Check the spelling, or search by email instead.
            </EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-140 border-collapse">
                <thead>
                  <tr className="text-left text-sm font-semibold text-muted">
                    <th scope="col" className="border-b border-border px-3.5 py-2.5">
                      Name
                    </th>
                    <th scope="col" className="border-b border-border px-3.5 py-2.5">
                      Role
                    </th>
                    <th scope="col" className="border-b border-border px-3.5 py-2.5">
                      Open claims
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((user) => (
                    <tr key={user.id} className="border-t border-border">
                      <td className="px-3.5 py-3">
                        <span className="flex items-center gap-3">
                          <Avatar name={user.fullName} />
                          <span className="flex flex-col">
                            <strong className="text-heading">{user.fullName}</strong>
                            <span className="text-muted">{user.email}</span>
                          </span>
                        </span>
                      </td>
                      <td className="px-3.5 py-3">
                        <Badge tone={user.role === "OFFICER" ? "strong" : "neutral"}>
                          {ROLE_LABELS[user.role]}
                        </Badge>
                      </td>
                      <td className="px-3.5 py-3 tabular-nums">
                        {openClaimsFor(user, claims.data)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabPanel>
      </Card>
    </>
  );
}
