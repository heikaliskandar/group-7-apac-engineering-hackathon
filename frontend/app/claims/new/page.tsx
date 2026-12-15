import type { Metadata } from "next";
import { NewClaimWizard } from "@/components/customer/new-claim/new-claim-wizard";

export const metadata: Metadata = { title: "Report an incident" };

export default function NewClaimPage() {
  return <NewClaimWizard />;
}
