import { CircleCheck } from "lucide-react";
import Link from "next/link";
import type { RefObject } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatReference } from "@/lib/claims/reference";
import type { ClaimDetail } from "@/lib/claims/types";
import { ROUTES } from "@/lib/site";

/**
 * Expected timeframes shown to the customer.
 * PLACEHOLDER COPY: confirm the real service levels with the claims team before launch.
 */
const NEXT_STEPS = [
  { title: "We review your claim", text: "A claims officer starts within 1 working day." },
  {
    title: "We may ask you a question",
    text: "If we need anything else, you'll see it on your claim page.",
  },
  { title: "You get a decision", text: "Most claims are decided within 5 working days." },
];

/** Shown after a claim is sent: its reference, what happens next, and how long it usually takes. */
export function ClaimSubmitted({
  claim,
  headingRef,
}: {
  claim: ClaimDetail;
  headingRef: RefObject<HTMLHeadingElement | null>;
}) {
  const reference = formatReference(claim.id);
  return (
    <>
      <PageHeader title="Report an incident" />
      <Card className="flex max-w-180 flex-col gap-6">
        <div role="status" className="flex flex-col items-start gap-3">
          <CircleCheck className="size-12 text-success" aria-hidden="true" />
          <h2 ref={headingRef} tabIndex={-1} className="text-2xl/tight">
            Your claim has been sent
          </h2>
          <p>
            Your claim number is <strong className="text-heading">{reference}</strong>. Keep it
            handy if you call us.
          </p>
          {claim.priority === "HIGH" && (
            <p className="text-muted">We&apos;re treating it as a priority.</p>
          )}
        </div>

        <section aria-labelledby="next-title" className="flex flex-col gap-3">
          <h3 id="next-title" className="text-lg">
            What happens next
          </h3>
          <ol className="flex flex-col gap-3">
            {NEXT_STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-3">
                <span className="grid size-8 flex-none place-items-center rounded-full bg-surface-2 font-semibold text-heading">
                  {index + 1}
                </span>
                <span className="flex flex-col">
                  <strong className="text-heading">{step.title}</strong>
                  <span className="text-muted">{step.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href={ROUTES.claim(claim.id)} className={buttonClasses({ size: "lg" })}>
            Track my claim
          </Link>
          <Link href={ROUTES.myClaims} className={buttonClasses({ variant: "ghost", size: "lg" })}>
            Back to my claims
          </Link>
        </div>
      </Card>
    </>
  );
}
