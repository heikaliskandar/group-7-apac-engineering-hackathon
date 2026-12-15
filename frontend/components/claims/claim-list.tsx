"use client";

import { ChevronRight, Clock } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import { useNow } from "@/hooks/use-now";
import { useUserName } from "@/hooks/use-users";
import { cn } from "@/lib/cn";
import { incidentIcon } from "@/lib/claims/incident-types";
import { formatReference } from "@/lib/claims/reference";
import type { Claim } from "@/lib/claims/types";
import { daysWaiting, isStuck, STUCK_AFTER_DAYS } from "@/lib/claims/urgency";
import { isClosed } from "@/lib/claims/workflow";
import { formatDate, formatDays } from "@/lib/format";
import { ROUTES } from "@/lib/site";
import { PriorityBadge, StatusBadge } from "./claim-badges";

/**
 * A list of claims. Customers get tappable cards (mobile first); officers get a dense table
 * with priority, customer, waiting time and owner. Every row links to the claim.
 */
export function ClaimList({
  claims,
  audience,
}: {
  claims: Claim[];
  audience: "customer" | "officer";
}) {
  return audience === "customer" ? (
    <CustomerCards claims={claims} />
  ) : (
    <OfficerTable claims={claims} />
  );
}

function CustomerCards({ claims }: { claims: Claim[] }) {
  return (
    <ul className="flex flex-col divide-y divide-border">
      {claims.map((claim) => {
        const Icon = incidentIcon(claim.incidentType);
        return (
          <li key={claim.id}>
            <Link
              href={ROUTES.claim(claim.id)}
              className="-mx-2 flex items-center gap-4 rounded-control px-2 py-4 hover:bg-surface-2"
            >
              <span className="grid size-11 flex-none place-items-center rounded-full bg-surface-2 text-heading">
                <Icon className="size-5.5" aria-hidden="true" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <strong className="text-heading">{claim.incidentType}</strong>
                  <span className="text-muted">{formatReference(claim.id)}</span>
                </span>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <StatusBadge status={claim.status} audience="customer" />
                  <span className="text-muted">Reported {formatDate(claim.createdAt)}</span>
                </span>
              </span>
              <ChevronRight className="size-5 flex-none text-muted" aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function OfficerTable({ claims }: { claims: Claim[] }) {
  const userName = useUserName();
  const now = useNow();

  return (
    <div className="-mx-4 overflow-x-auto sm:mx-0">
      <table className="w-full min-w-200 border-collapse">
        <caption className="sr-only">Claims, most urgent first</caption>
        <thead>
          <tr className="text-left text-sm font-semibold whitespace-nowrap text-muted">
            <Th>Claim</Th>
            <Th>Priority</Th>
            <Th>Status</Th>
            <Th>Customer</Th>
            <Th>Waiting</Th>
            <Th>Officer</Th>
          </tr>
        </thead>
        <tbody>
          {claims.map((claim) => {
            const stuck = now ? isStuck(claim, now) : false;
            const officer = userName(claim.assignedOfficerId);
            return (
              <tr key={claim.id} className="border-t border-border hover:bg-surface-2">
                <Td>
                  <Link
                    href={ROUTES.officerClaim(claim.id)}
                    className="flex flex-col font-semibold text-heading underline-offset-4 hover:underline"
                  >
                    {formatReference(claim.id)}
                    <span className="font-normal text-muted">{claim.incidentType}</span>
                  </Link>
                </Td>
                <Td>
                  <PriorityBadge priority={claim.priority} />
                </Td>
                <Td>
                  <StatusBadge status={claim.status} audience="officer" />
                </Td>
                <Td>{claim.contactName ?? userName(claim.customerId)}</Td>
                <Td>
                  {isClosed(claim.status) ? (
                    <span className="text-muted">Closed</span>
                  ) : (
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 whitespace-nowrap",
                        stuck ? "font-semibold text-warning" : "text-muted",
                      )}
                    >
                      {stuck && <Clock className="size-4.5" aria-hidden="true" />}
                      {now ? formatDays(daysWaiting(claim, now)) : ""}
                      {stuck && (
                        <span className="sr-only">, waiting over {STUCK_AFTER_DAYS} days</span>
                      )}
                    </span>
                  )}
                </Td>
                <Td>
                  {claim.assignedOfficerId ? (
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                      <Avatar name={officer} size="sm" />
                      {officer}
                    </span>
                  ) : (
                    <span className="text-muted">Nobody yet</span>
                  )}
                </Td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Th({ children }: { children: ReactNode }) {
  return (
    <th scope="col" className="border-b border-border px-4 py-3">
      {children}
    </th>
  );
}

function Td({ children }: { children: ReactNode }) {
  return <td className="px-4 py-3.5 align-middle">{children}</td>;
}
