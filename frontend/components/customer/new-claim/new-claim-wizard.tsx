"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Send } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch, type FieldPath } from "react-hook-form";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RequiredNote } from "@/components/ui/required-mark";
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";
import { StepProgress } from "@/components/ui/step-progress";
import { useCreateClaim } from "@/hooks/use-claims";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useIsClient } from "@/hooks/use-is-client";
import { errorMessage } from "@/lib/api";
import { clearDraft, loadDraft, saveDraft } from "@/lib/claims/draft";
import {
  EMPTY_NEW_CLAIM,
  isFutureIncident,
  newClaimSchema,
  toCreateClaimInput,
  type NewClaimValues,
} from "@/lib/claims/new-claim-schema";
import type { ClaimDetail } from "@/lib/claims/types";
import { ROUTES } from "@/lib/site";
import { ClaimSubmitted } from "./claim-submitted";
import { SCREENS, STEP_TITLES, WizardScreen } from "./wizard-screens";

/**
 * "Report an incident" as a step-by-step wizard: one question per screen, a visible
 * "Step 2 of 5" indicator, answers saved in the browser as you go, and a review before sending.
 */
export function NewClaimWizard() {
  const isClient = useIsClient();
  const session = useCurrentUser();

  // The saved draft lives in the browser, so wait until we're there before drawing the form.
  if (!isClient || session.status !== "signed-in") {
    return (
      <>
        <PageHeader title="Report an incident" />
        <Card className="max-w-180">
          <SkeletonGroup label="Loading the form…" className="flex flex-col gap-4">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-2 w-full" />
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </SkeletonGroup>
        </Card>
      </>
    );
  }
  return <Wizard username={session.user.username} />;
}

function Wizard({ username }: { username: string }) {
  const [draft] = useState(() => loadDraft(username));
  const [screenIndex, setScreenIndex] = useState(() =>
    Math.min(draft?.screen ?? 0, SCREENS.length - 1),
  );
  const [submitted, setSubmitted] = useState<ClaimDetail | null>(null);
  const [uploading, setUploading] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  const createClaim = useCreateClaim();

  const form = useForm<NewClaimValues>({
    resolver: zodResolver(newClaimSchema),
    defaultValues: { ...EMPTY_NEW_CLAIM, ...draft?.values },
    // Check answers when they press Continue, then clear each error as they fix it.
    // (Checking on blur made errors vanish mid-click, so the button moved and the click was lost.)
    mode: "onSubmit",
    reValidateMode: "onChange",
  });
  const values = useWatch({ control: form.control });
  const screen = SCREENS[screenIndex]!;

  // Save as they go, so a refresh doesn't lose their answers.
  useEffect(() => {
    if (!submitted)
      saveDraft(username, { screen: screenIndex, values: values as Partial<NewClaimValues> });
  }, [username, screenIndex, values, submitted]);

  // Move focus to the new question, so keyboard and screen-reader users start in the right place.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [screenIndex, submitted]);

  async function next() {
    const fields: Array<FieldPath<NewClaimValues>> = [...screen.fields];
    const valid = fields.length === 0 || (await form.trigger(fields, { shouldFocus: true }));
    if (!valid) return;
    if (screen.id === "when") {
      const { incidentDate, incidentTime } = form.getValues();
      if (isFutureIncident(incidentDate, incidentTime)) {
        form.setError(
          "incidentTime",
          { message: "That time hasn't happened yet. Please check it." },
          { shouldFocus: true },
        );
        return;
      }
    }
    setScreenIndex((index) => Math.min(index + 1, SCREENS.length - 1));
  }

  function back() {
    createClaim.reset();
    setScreenIndex((index) => Math.max(index - 1, 0));
  }

  function goTo(id: (typeof SCREENS)[number]["id"]) {
    setScreenIndex(SCREENS.findIndex((candidate) => candidate.id === id));
  }

  const send = form.handleSubmit(
    (checked) => {
      if (createClaim.isPending) return;
      createClaim.mutate(toCreateClaimInput(checked), {
        onSuccess: (claim) => {
          clearDraft(username);
          setSubmitted(claim);
        },
      });
    },
    // Something earlier is missing (e.g. an old draft): take them to the first screen with a problem.
    (errors) => {
      const first = SCREENS.findIndex((candidate) =>
        candidate.fields.some((field) => field in errors),
      );
      if (first >= 0) setScreenIndex(first);
    },
  );

  if (submitted) return <ClaimSubmitted claim={submitted} headingRef={headingRef} />;

  const isLast = screenIndex === SCREENS.length - 1;
  return (
    <>
      <PageHeader
        title="Report an incident"
        crumbs={[{ label: "My claims", href: ROUTES.myClaims }, { label: "Report an incident" }]}
      />

      <Card className="max-w-180">
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (isLast) void send();
            else void next();
          }}
          className="flex flex-col gap-6"
        >
          <StepProgress steps={STEP_TITLES} current={screen.step} />
          {screen.fields.length > 0 && <RequiredNote />}

          <WizardScreen
            screen={screen}
            form={form}
            headingRef={headingRef}
            onEdit={goTo}
            onUploadingChange={setUploading}
          />

          {createClaim.isError && (
            <Alert tone="danger" title="Your claim wasn't sent">
              {errorMessage(createClaim.error)} Your answers are saved, so you can try again.
            </Alert>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
            {screenIndex > 0 ? (
              <Button variant="ghost" size="lg" onClick={back} disabled={createClaim.isPending}>
                <ArrowLeft className="size-5" aria-hidden="true" />
                Back
              </Button>
            ) : (
              <Link
                href={ROUTES.myClaims}
                className={buttonClasses({ variant: "ghost", size: "lg" })}
              >
                Cancel
              </Link>
            )}

            <Button
              type="submit"
              size="lg"
              disabled={createClaim.isPending || (screen.id === "documents" && uploading)}
              className="w-full sm:w-auto"
            >
              {isLast ? (
                <>
                  <Send className="size-5" aria-hidden="true" />
                  {createClaim.isPending ? "Sending…" : "Send my claim"}
                </>
              ) : (
                <>
                  {screen.id === "documents" && uploading ? "Waiting for uploads…" : "Continue"}
                  <ArrowRight className="size-5" aria-hidden="true" />
                </>
              )}
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}
