"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { claimKeys } from "@/hooks/use-claims";
import { api } from "@/lib/api";
import { showBrowserPopup } from "@/lib/notifications/browser-popup";
import type { AppNotification } from "@/lib/notifications/types";

/** How often to check for officer updates. Real-time push is out of scope (backend/README.md). */
export const NOTIFICATIONS_POLL_MS = 30_000;

export const notificationKeys = { all: ["notifications"] as const };

/**
 * The signed-in customer's notifications (GET /me/notifications), checked every 30 seconds.
 * Anything new since the last check also appears as a toast and a browser pop-up, and the
 * claim data is refreshed so the open page shows the officer's change. The first load
 * never pops anything up: those updates are already in the bell.
 */
export function useNotifications({ enabled = true }: { enabled?: boolean } = {}) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: notificationKeys.all,
    queryFn: () => api.getNotifications(),
    refetchInterval: NOTIFICATIONS_POLL_MS,
    enabled,
  });

  const seen = useRef<Set<string> | null>(null);
  const [toasts, setToasts] = useState<AppNotification[]>([]);

  useEffect(() => {
    const items = query.data?.items;
    if (!items) return;
    if (seen.current === null) {
      seen.current = new Set(items.map((item) => item.id));
      return;
    }
    const fresh = items.filter((item) => !seen.current!.has(item.id));
    if (fresh.length === 0) return;
    fresh.forEach((item) => seen.current!.add(item.id));
    // Oldest first, so the newest toast ends up at the bottom of the stack.
    const unread = fresh.filter((item) => !item.read).reverse();
    unread.forEach(showBrowserPopup);
    if (unread.length > 0) setToasts((current) => [...current, ...unread]);
    void queryClient.invalidateQueries({ queryKey: claimKeys.all });
  }, [query.data, queryClient]);

  const markRead = useMutation({
    // Up to the newest item shown, so an update that lands meanwhile stays unread.
    mutationFn: () => api.markNotificationsRead(query.data?.items[0]?.at),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: notificationKeys.all }),
  });

  const dismissToast = useCallback(
    (id: string) => setToasts((current) => current.filter((toast) => toast.id !== id)),
    [],
  );

  return {
    items: query.data?.items ?? [],
    unreadCount: query.data?.unreadCount ?? 0,
    isError: query.isError,
    toasts,
    dismissToast,
    markAllRead: () => markRead.mutate(),
    isMarkingRead: markRead.isPending,
  };
}
