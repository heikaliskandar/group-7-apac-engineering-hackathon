"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type ClaimQuery, type OfficerActionInput } from "@/lib/api";
import type { CreateClaimInput } from "@/lib/claims/new-claim-schema";
import type { ClaimDetail } from "@/lib/claims/types";

/** Query keys in one place, so invalidation always matches. */
export const claimKeys = {
  all: ["claims"] as const,
  mine: () => ["claims", "mine"] as const,
  list: (query: ClaimQuery) => ["claims", "list", query] as const,
  detail: (id: string) => ["claims", "detail", id] as const,
};

/** The signed-in customer's claims, newest first. */
export function useMyClaims({ enabled = true } = {}) {
  return useQuery({ queryKey: claimKeys.mine(), queryFn: () => api.listMyClaims(), enabled });
}

/** Every claim, most urgent first (officers). */
export function useClaims(query: ClaimQuery = {}, { enabled = true } = {}) {
  return useQuery({
    queryKey: claimKeys.list(query),
    queryFn: () => api.listClaims(query),
    enabled,
  });
}

export function useClaim(id: string) {
  return useQuery({ queryKey: claimKeys.detail(id), queryFn: () => api.getClaim(id) });
}

/** After any change: show the new claim at once, refresh lists in the background. */
function useOnClaimChanged() {
  const queryClient = useQueryClient();
  return (claim: ClaimDetail) => {
    queryClient.setQueryData(claimKeys.detail(claim.id), claim);
    void queryClient.invalidateQueries({ queryKey: claimKeys.all });
  };
}

export function useCreateClaim() {
  const onChanged = useOnClaimChanged();
  return useMutation({
    mutationFn: (input: CreateClaimInput) => api.createClaim(input),
    onSuccess: onChanged,
  });
}

/** The customer's answer to "we need more information". */
export function useReplyToClaim(claimId: string) {
  const onChanged = useOnClaimChanged();
  return useMutation({
    mutationFn: (message: string) => api.replyToClaim(claimId, message),
    onSuccess: onChanged,
  });
}

/** The customer withdraws a claim before the decision. */
export function useWithdrawClaim(claimId: string) {
  const onChanged = useOnClaimChanged();
  return useMutation({
    mutationFn: (reason?: string) => api.withdrawClaim(claimId, reason),
    onSuccess: onChanged,
  });
}

/** Take on, request info, approve or reject. */
export function useClaimAction(claimId: string) {
  const onChanged = useOnClaimChanged();
  return useMutation({
    mutationFn: (input: OfficerActionInput) => api.performAction(claimId, input),
    onSuccess: onChanged,
  });
}
