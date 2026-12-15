"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import type { AppNotification } from "@/lib/notifications/types";
import { ROUTES } from "@/lib/site";

const TOAST_MS = 6000;

/** Stack of short-lived toasts in the bottom-right corner. Screen readers announce each one. */
export function NotificationToasts({
  toasts,
  onDismiss,
  onOpen,
  claimHref = ROUTES.claim,
}: {
  toasts: AppNotification[];
  /** Where a toast links to; officers open claims in their own workspace. */
  claimHref?: (claimId: string) => string;
  onDismiss: (id: string) => void;
  /** Called when the person follows a toast to its claim, e.g. to mark it read. */
  onOpen?: (id: string) => void;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2"
    >
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          toast={toast}
          href={claimHref(toast.claimId)}
          onDismiss={onDismiss}
          onOpen={onOpen}
        />
      ))}
    </div>
  );
}

function Toast({
  toast,
  href,
  onDismiss,
  onOpen,
}: {
  toast: AppNotification;
  href: string;
  onDismiss: (id: string) => void;
  onOpen?: (id: string) => void;
}) {
  // Each toast removes itself after a few seconds.
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-card border border-border bg-surface p-4 shadow-card",
        toast.actionRequired && "border-l-4 border-l-warning",
      )}
    >
      <div className="min-w-0 flex-1">
        <Link
          href={href}
          onClick={() => {
            onOpen?.(toast.id);
            onDismiss(toast.id);
          }}
          className="font-semibold text-heading underline-offset-2 hover:underline"
        >
          {toast.title}
        </Link>
        <p className="mt-0.5 wrap-anywhere text-muted">{toast.message || toast.claimTitle}</p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="size-7 shrink-0"
        aria-label="Dismiss"
        onClick={() => onDismiss(toast.id)}
      >
        <X className="size-4" aria-hidden="true" />
      </Button>
    </div>
  );
}
