"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useNotifications } from "@/hooks/use-notifications";
import { formatReference } from "@/lib/claims/reference";
import { cn } from "@/lib/cn";
import { formatDateTime } from "@/lib/format";
import { browserPopupsSupported, enableBrowserPopups } from "@/lib/notifications/browser-popup";
import type { AppNotification } from "@/lib/notifications/types";
import { ROUTES } from "@/lib/site";
import { NotificationToasts } from "./notification-toast";

/**
 * The notification bell for the top bar. Customers see what officers did on their claims;
 * officers see what customers did on claims assigned to them or not taken yet
 * (GET /me/notifications, checked every 30 seconds). It owns its dropdown, its toasts
 * and the browser pop-up permission. Each item links to its claim.
 */
export function NotificationBell({ className }: { className?: string }) {
  const {
    items,
    toasts,
    unreadCount,
    isError,
    markAllRead,
    markOneRead,
    isMarkingRead,
    dismissToast,
  } = useNotifications();
  const current = useCurrentUser();
  // Officers open claims in their own workspace.
  const claimHref =
    current.status === "signed-in" && current.user.role === "OFFICER"
      ? ROUTES.officerClaim
      : ROUTES.claim;
  const [open, setOpen] = useState(false);
  // Only shown inside the dropdown, which never renders on the server, so reading
  // the browser permission here cannot cause a hydration mismatch.
  const [popupsOn, setPopupsOn] = useState(
    () => browserPopupsSupported() && Notification.permission === "granted",
  );
  const wrapper = useRef<HTMLDivElement>(null);

  // Close the dropdown on Escape or on a click outside it.
  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    function onClick(event: MouseEvent) {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  async function turnOnPopups() {
    setPopupsOn((await enableBrowserPopups()) === "granted");
  }

  return (
    <div ref={wrapper} className={cn("relative inline-block", className)}>
      <Button
        variant="ghost"
        size="icon"
        aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((value) => !value)}
        className="relative"
      >
        <Bell className="size-5" aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-1 right-1 grid min-w-4.5 place-items-center rounded-full bg-danger px-1 text-[11px] leading-4.5 font-bold text-white"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </Button>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-card border border-border bg-surface shadow-card">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-base font-semibold">Notifications</h2>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                className="h-8 px-2"
                onClick={markAllRead}
                disabled={isMarkingRead}
              >
                Mark all read
              </Button>
            )}
          </div>

          {isError && items.length === 0 ? (
            <p className="px-4 py-8 text-center text-muted">
              We couldn&apos;t load your updates. We&apos;ll try again shortly.
            </p>
          ) : items.length === 0 ? (
            <p className="px-4 py-8 text-center text-muted">You&apos;re all caught up.</p>
          ) : (
            <ul className="max-h-96 divide-y divide-border overflow-y-auto">
              {items.map((item) => (
                <NotificationItem
                  key={item.id}
                  item={item}
                  href={claimHref(item.claimId)}
                  onOpen={() => {
                    if (!item.read) markOneRead(item.id);
                    setOpen(false);
                  }}
                />
              ))}
            </ul>
          )}

          {!popupsOn && browserPopupsSupported() && (
            <div className="border-t border-border p-3">
              <Button variant="outline" className="h-8 w-full px-2" onClick={turnOnPopups}>
                Turn on pop-ups
              </Button>
            </div>
          )}
        </div>
      )}

      <NotificationToasts
        toasts={toasts}
        claimHref={claimHref}
        onDismiss={dismissToast}
        onOpen={markOneRead}
      />
    </div>
  );
}

function NotificationItem({
  item,
  href,
  onOpen,
}: {
  item: AppNotification;
  href: string;
  onOpen: () => void;
}) {
  return (
    <li>
      <Link
        href={href}
        onClick={onOpen}
        className={cn("flex gap-3 px-4 py-3 hover:bg-surface-2", !item.read && "bg-primary-soft")}
      >
        {/* Warning dot for items that need the reader to act. */}
        <span
          aria-hidden="true"
          className={cn(
            "mt-1.5 size-2 shrink-0 rounded-full",
            item.actionRequired ? "bg-warning" : "bg-transparent",
          )}
        />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-heading">
            {item.title}
            {!item.read && <span className="sr-only"> (unread)</span>}
          </span>
          {item.message && (
            <span className="mt-0.5 block wrap-anywhere text-muted">{item.message}</span>
          )}
          <span className="mt-1 block text-xs text-muted">
            {item.claimTitle} · {formatReference(item.claimId)} ·{" "}
            <time dateTime={item.at}>{formatDateTime(item.at)}</time>
          </span>
        </span>
      </Link>
    </li>
  );
}
