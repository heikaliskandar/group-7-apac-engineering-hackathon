import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Claims queue" };

export default function OfficerQueuePage() {
  return (
    <ComingSoon
      title="Claims queue"
      description="The officer queue, sorted by urgency, is coming next."
    />
  );
}
