import type { Metadata } from "next";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Report an incident" };

export default function NewClaimPage() {
  return (
    <ComingSoon
      title="Report an incident"
      description="The incident form (what, when, where, description and photos) is coming next."
    />
  );
}
