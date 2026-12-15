"use client";

import { RefreshCw } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api";

/** Placeholder rows while a list loads. */
export function ListSkeleton({
  rows = 4,
  label = "Loading claims…",
}: {
  rows?: number;
  label?: string;
}) {
  return (
    <Card>
      <SkeletonGroup label={label} className="flex flex-col gap-4">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="flex items-center gap-4">
            <Skeleton className="size-11 flex-none rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-4 w-2/3" />
            </div>
            <Skeleton className="hidden h-7 w-28 rounded-full sm:block" />
          </div>
        ))}
      </SkeletonGroup>
    </Card>
  );
}

/** Placeholder for a claim page: a wide column and a narrow one. */
export function DetailSkeleton({ label = "Loading the claim…" }: { label?: string }) {
  return (
    <SkeletonGroup label={label} className="flex flex-col gap-5">
      <Skeleton className="h-9 w-56" />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="flex flex-col gap-4">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-32 w-full" />
        </Card>
        <Card className="flex flex-col gap-4">
          <Skeleton className="h-7 w-32 rounded-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-11 w-full" />
        </Card>
      </div>
    </SkeletonGroup>
  );
}

/** Shown when loading failed: what happened, and a way to try again. */
export function ErrorCard({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <Alert
      tone="danger"
      title="We couldn't load this"
      action={
        onRetry && (
          <Button variant="outline" onClick={onRetry}>
            <RefreshCw className="size-4.5" aria-hidden="true" />
            Try again
          </Button>
        )
      }
    >
      {errorMessage(error)}
    </Alert>
  );
}
