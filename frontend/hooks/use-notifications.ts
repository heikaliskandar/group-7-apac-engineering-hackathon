"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { claimKeys } from "@/hooks/use-claims";
import { api } from "@/lib/api";
import { showBrowserPopup } from "@/lib/notifications/browser-popup";
import type { AppNotification, NotificationFeed } from "@/lib/notifications/types";

/** How often to check for updates. Real-time push is out of scope (backend/README.md). */
export const NOTIFICATIONS_POLL_MS = 30_000;

export const notificationKeys = { all: ["notifications"] as const };

/**
 * The signed-in person's notifications (GET /me/notifications), checked every 30 seconds:
 * officer actions for customers; customer actions (new claim, reply, withdrawal) for
 * officers. Anything new since the last check also appears as a toast and a browser pop-up,
 * and the claim data is refreshed so the open page shows the change. The first load never
 * pops anything up: those updates are already in the bell.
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

  /** Updates the cached feed straight away, so the badge drops without waiting for the server. */
  function markLocally(isNowRead: (item: AppNotification) => boolean) {
    queryClient.setQueryData<NotificationFeed>(notificationKeys.all, (feed) => {
      if (!feed) return feed;
      let cleared = 0;
      const items = feed.items.map((item) => {
        if (item.read || !isNowRead(item)) return item;
        cleared += 1;
        return { ...item, read: true };
      });
      return { ...feed, items, unreadCount: Math.max(0, feed.unreadCount - cleared) };
    });
  }

  const refresh = () => queryClient.invalidateQueries({ queryKey: notificationKeys.all });

  const markRead = useMutation({
    // Up to the newest item shown, so an update that lands meanwhile stays unread.
    mutationFn: (upTo: string | undefined) => api.markNotificationsRead(upTo),
    onMutate: async (upTo) => {
      await queryClient.cancelQueries({ queryKey: notificationKeys.all });
      markLocally((item) => upTo === undefined || item.at <= upTo);
    },
    onSettled: refresh,
  });

  const markOneRead = useMutation({
    mutationFn: (id: string) => api.markNotificationRead(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: notificationKeys.all });
      markLocally((item) => item.id === id);
    },
    onSettled: refresh,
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
    markAllRead: () => markRead.mutate(query.data?.items[0]?.at),
    /** Marks one notification read, e.g. when the person opens it. */
    markOneRead: (id: string) => markOneRead.mutate(id),
    isMarkingRead: markRead.isPending,
  };
}
