"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

/** Everyone in the system (officers only). */
export function useUsers() {
  return useQuery({
    queryKey: ["users"],
    queryFn: () => api.listUsers(),
    staleTime: Infinity, // The user list rarely changes during a session.
  });
}

/**
 * Returns a function that turns a user id into a display name, e.g. "1" → "Sam Tan".
 * Gives "" while the list is still loading, so raw ids never flash on screen.
 */
export function useUserName(): (userId: string | null | undefined) => string {
  const { data: users } = useUsers();
  return (userId) => {
    if (!userId) return "—";
    if (!users) return "";
    return users.find((user) => user.id === userId)?.fullName ?? "Unknown user";
  };
}
