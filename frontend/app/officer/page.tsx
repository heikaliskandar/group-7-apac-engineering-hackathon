import type { Metadata } from "next";
import { ClaimsQueue } from "@/components/officer/claims-queue";

export const metadata: Metadata = { title: "Claims queue" };

export default function ClaimsQueuePage() {
  return <ClaimsQueue />;
}
