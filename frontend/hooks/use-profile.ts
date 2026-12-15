"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { updateSessionName } from "@/lib/auth/session";
import type { ProfileUpdate } from "@/lib/users/types";

const profileKey = ["profile"] as const;

export function useProfile() {
  return useQuery({ queryKey: profileKey, queryFn: () => api.getProfile() });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ProfileUpdate) => api.updateProfile(input),
    onSuccess: (profile) => {
      queryClient.setQueryData(profileKey, profile);
      updateSessionName(profile.fullName);
      void queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
}
