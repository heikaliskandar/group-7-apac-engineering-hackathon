"use client";

import { Check, CircleAlert, Minus, X } from "lucide-react";
import Link from "next/link";
import type { ReactNode, RefObject } from "react";
import { Controller, useWatch, type FieldPath, type UseFormReturn } from "react-hook-form";
import { FileUpload } from "@/components/claims/file-upload";
import { Button } from "@/components/ui/button";
import { ChoiceCards } from "@/components/ui/choice-cards";
import { fieldDescribedBy, FormField } from "@/components/ui/form-field";
import { RequiredMark } from "@/components/ui/required-mark";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useNow } from "@/hooks/use-now";
import { useProfile } from "@/hooks/use-profile";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { INCIDENT_TYPES } from "@/lib/claims/incident-types";
import { DESCRIPTION_MAX, todayIso, type NewClaimValues } from "@/lib/claims/new-claim-schema";
import { DAMAGE_SEVERITY_LABELS, priorityFor } from "@/lib/claims/priority";
import type { DamageSeverity } from "@/lib/claims/types";
import { formatBytes, formatDate } from "@/lib/format";
import { ROUTES } from "@/lib/site";

/** The five steps shown in the progress indicator. */
export const STEP_TITLES = [
  "What happened?",
  "When and where?",
  "About the incident",
  "Photos and documents",
  "Check and send",
] as const;

/**
 * Every screen in order. Step 3 asks one question per screen, so it has four screens.
 * `fields` are the answers checked before moving on.
 */
export const SCREENS = [
  { id: "type", step: 0, fields: ["incidentType"] },
  { id: "when", step: 1, fields: ["incidentDate", "incidentTime", "location"] },
  { id: "injured", step: 2, fields: ["anyoneInjured"], question: 1 },
  { id: "drivable", step: 2, fields: ["carDrivable"], question: 2 },
  { id: "severity", step: 2, fields: ["damageSeverity"], question: 3 },
  { id: "description", step: 2, fields: ["description"], question: 4 },
  { id: "documents", step: 3, fields: [] },
  { id: "review", step: 4, fields: [] },
] as const satisfies ReadonlyArray<{
  id: string;
  step: number;
  fields: ReadonlyArray<keyof NewClaimValues>;
  question?: number;
}>;

export type Screen = (typeof SCREENS)[number];
type ScreenId = Screen["id"];
const QUESTIONS_IN_STEP_3 = 4;

const YES_NO = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
] as const;

const SEVERITY_OPTIONS = (Object.keys(DAMAGE_SEVERITY_LABELS) as DamageSeverity[]).map((value) => {
  const [label, description] = DAMAGE_SEVERITY_LABELS[value].split(": ");
  return { value, label: label!, description };
});

const toYesNo = (value: boolean | undefined) =>
  value === undefined ? undefined : value ? "yes" : "no";

const LEGEND_CLASS = "text-xl/tight sm:text-2xl/tight";

/** The question for one screen of the wizard. */
export function WizardScreen({
  screen,
  form,
  headingRef,
  onEdit,
  onUploadingChange,
}: {
  screen: Screen;
  form: UseFormReturn<NewClaimValues>;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onEdit: (id: ScreenId) => void;
  onUploadingChange: (busy: boolean) => void;
}) {
  const { control, formState, getValues, setValue } = form;
  const { errors } = formState;

  /** Once an answer has an error, check it again as they change it, so the error clears when fixed. */
  const revalidate = (name: FieldPath<NewClaimValues>) => {
    if (form.getFieldState(name).error) void form.trigger(name);
  };
  const register = (name: "incidentDate" | "incidentTime" | "location" | "description") =>
    form.register(name, { onChange: () => revalidate(name) });
  const now = useNow();
  const descriptionLength = useWatch({ control, name: "description" })?.length ?? 0;
  const documents = useWatch({ control, name: "documents" }) ?? [];

  /** Focusable title, so focus lands here when the screen changes. Visually it's the question. */
  const title = (text: string, hint?: string, { required = false } = {}) => (
    <div className="flex flex-col gap-1.5">
      {"question" in screen && (
        <p className="text-muted">
          Question {screen.question} of {QUESTIONS_IN_STEP_3}
        </p>
      )}
      <h2
        ref={headingRef}
        tabIndex={-1}
        className={cn(LEGEND_CLASS, "focus-visible:outline-offset-4")}
      >
        {text}
        {required && <RequiredMark />}
      </h2>
      {hint && <p className="text-muted">{hint}</p>}
    </div>
  );

  switch (screen.id) {
    case "type":
      return (
        <>
          {title("What happened?", "Choose the closest match. You can explain more later.", {
            required: true,
          })}
          <Controller
            control={control}
            name="incidentType"
            render={({ field, fieldState }) => (
              <ChoiceCards
                name={field.name}
                legend="Type of incident"
                legendClassName="sr-only"
                required
                columns={2}
                options={INCIDENT_TYPES.map((option) => ({
                  value: option.value,
                  label: option.value,
                  description: option.description,
                  icon: option.icon,
                }))}
                value={field.value || undefined}
                onChange={(value) => {
                  field.onChange(value);
                  revalidate(field.name);
                }}
                error={fieldState.error?.message}
              />
            )}
          />
        </>
      );

    case "when":
      return (
        <>
          {title("When and where did it happen?", "Your best guess is fine if you're not sure.")}
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              htmlFor="incidentDate"
              label="Date"
              required
              error={errors.incidentDate?.message}
            >
              <Input
                id="incidentDate"
                aria-required="true"
                type="date"
                max={now ? todayIso(now) : undefined}
                aria-invalid={Boolean(errors.incidentDate)}
                aria-describedby={fieldDescribedBy("incidentDate", { error: errors.incidentDate })}
                {...register("incidentDate")}
              />
            </FormField>
            <FormField
              htmlFor="incidentTime"
              label="Time (optional)"
              error={errors.incidentTime?.message}
            >
              <Input
                id="incidentTime"
                type="time"
                aria-invalid={Boolean(errors.incidentTime)}
                aria-describedby={fieldDescribedBy("incidentTime", { error: errors.incidentTime })}
                {...register("incidentTime")}
              />
            </FormField>
          </div>
          <FormField
            htmlFor="location"
            label="Where"
            required
            hint="A street, area or car park, like “Mid Valley car park, level 2”."
            error={errors.location?.message}
          >
            <Input
              id="location"
              aria-required="true"
              autoComplete="off"
              aria-invalid={Boolean(errors.location)}
              aria-describedby={fieldDescribedBy("location", {
                hint: true,
                error: errors.location,
              })}
              {...register("location")}
            />
          </FormField>
        </>
      );

    case "injured":
    case "drivable": {
      const name = screen.id === "injured" ? "anyoneInjured" : "carDrivable";
      const question =
        screen.id === "injured" ? "Was anyone hurt?" : "Can the car still be driven safely?";
      const hint =
        screen.id === "injured"
          ? "Include you, your passengers, the other driver or anyone nearby. If someone needs help now, call 999 first."
          : "Choose “No” if it was towed, won't start, or has a warning light on.";
      return (
        <>
          {title(question, hint, { required: true })}
          <Controller
            control={control}
            name={name}
            render={({ field, fieldState }) => (
              <ChoiceCards
                name={field.name}
                legend={question}
                legendClassName="sr-only"
                required
                columns={2}
                options={YES_NO}
                value={toYesNo(field.value)}
                onChange={(value) => {
                  field.onChange(value === "yes");
                  revalidate(field.name);
                }}
                error={fieldState.error?.message}
              />
            )}
          />
        </>
      );
    }

    case "severity":
      return (
        <>
          {title(
            "How bad does the damage look?",
            "Don't worry about getting it exactly right. An officer will check.",
            { required: true },
          )}
          <Controller
            control={control}
            name="damageSeverity"
            render={({ field, fieldState }) => (
              <ChoiceCards
                name={field.name}
                legend="How bad does the damage look?"
                legendClassName="sr-only"
                required
                options={SEVERITY_OPTIONS}
                value={field.value}
                onChange={(value) => {
                  field.onChange(value);
                  revalidate(field.name);
                }}
                error={fieldState.error?.message}
              />
            )}
          />
        </>
      );

    case "description":
      return (
        <>
          {title(
            "Tell us what happened",
            "What was damaged, how it happened, and who else was involved.",
          )}
          <FormField
            htmlFor="description"
            label="What happened, in your own words"
            required
            labelAction={
              <span
                className={cn(descriptionLength > DESCRIPTION_MAX ? "text-danger" : "text-muted")}
              >
                {descriptionLength} / {DESCRIPTION_MAX}
              </span>
            }
            error={errors.description?.message}
          >
            <Textarea
              id="description"
              aria-required="true"
              rows={6}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={fieldDescribedBy("description", { error: errors.description })}
              {...register("description")}
            />
          </FormField>
        </>
      );

    case "documents":
      return (
        <>
          {title(
            "Add photos and documents (optional)",
            "Optional, but it helps us decide faster: photos of the damage, a police report or a repair quote.",
          )}
          <FileUpload
            files={documents}
            upload={(file, options) => api.uploadFile(file, options)}
            onAdd={(file) => {
              const current = getValues("documents");
              if (current.some((existing) => existing.url === file.url)) return;
              setValue("documents", [...current, file]);
            }}
            onRemove={(url) =>
              setValue(
                "documents",
                getValues("documents").filter((file) => file.url !== url),
              )
            }
            onBusyChange={onUploadingChange}
          />
        </>
      );

    case "review":
      return (
        <>
          {title("Check your claim", "Make sure everything is right before you send it.")}
          <Review values={getValues()} onEdit={onEdit} />
        </>
      );
  }
}

/** Every answer, with a "Change" button that jumps back to that screen. */
function Review({ values, onEdit }: { values: NewClaimValues; onEdit: (id: ScreenId) => void }) {
  const profile = useProfile();
  const answered =
    values.anyoneInjured !== undefined &&
    values.carDrivable !== undefined &&
    values.damageSeverity !== undefined;
  const urgent = answered && priorityFor(values as Required<NewClaimValues>) === "HIGH";

  return (
    <div className="flex flex-col gap-5">
      <dl className="flex flex-col divide-y divide-border rounded-control border border-border">
        <ReviewRow label="What happened" onEdit={() => onEdit("type")}>
          {values.incidentType}
        </ReviewRow>
        <ReviewRow label="When" onEdit={() => onEdit("when")}>
          {values.incidentDate ? formatDate(values.incidentDate) : "—"}
          {values.incidentTime && `, ${values.incidentTime}`}
        </ReviewRow>
        <ReviewRow label="Where" onEdit={() => onEdit("when")}>
          {values.location}
        </ReviewRow>
        <ReviewRow label="Was anyone hurt?" onEdit={() => onEdit("injured")}>
          <YesNo value={values.anyoneInjured} />
        </ReviewRow>
        <ReviewRow label="Can the car be driven?" onEdit={() => onEdit("drivable")}>
          <YesNo value={values.carDrivable} />
        </ReviewRow>
        <ReviewRow label="Damage" onEdit={() => onEdit("severity")}>
          {values.damageSeverity
            ? DAMAGE_SEVERITY_LABELS[values.damageSeverity].split(":")[0]
            : "—"}
        </ReviewRow>
        <ReviewRow label="In your words" onEdit={() => onEdit("description")}>
          <span className="font-normal whitespace-pre-wrap">{values.description}</span>
        </ReviewRow>
        <ReviewRow label="Photos and documents" onEdit={() => onEdit("documents")}>
          {values.documents.length === 0 ? (
            "None added"
          ) : (
            <ul className="font-normal">
              {values.documents.map((file) => (
                <li key={file.url} className="truncate">
                  {file.name} <span className="text-muted">({formatBytes(file.size)})</span>
                </li>
              ))}
            </ul>
          )}
        </ReviewRow>
      </dl>

      {profile.data && (
        <p className="text-muted">
          We&apos;ll contact you at <strong className="text-text">{profile.data.email}</strong>
          {profile.data.phone && (
            <>
              {" "}
              or <strong className="text-text">{profile.data.phone}</strong>
            </>
          )}
          . Wrong details? Update them in{" "}
          <Link
            href={ROUTES.profile}
            className="font-semibold text-text underline underline-offset-4"
          >
            your profile
          </Link>{" "}
          (your answers here are saved).
        </p>
      )}

      {urgent && (
        <p className="flex gap-2.5 rounded-control bg-surface-2 px-4 py-3">
          <CircleAlert className="mt-1 size-4.5 flex-none text-heading" aria-hidden="true" />
          Because someone was hurt, the car can&apos;t be driven or the damage is major, we&apos;ll
          treat your claim as a priority.
        </p>
      )}
    </div>
  );
}

function ReviewRow({
  label,
  onEdit,
  children,
}: {
  label: string;
  onEdit: () => void;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 px-4 py-3">
      <div className="flex min-w-0 flex-1 flex-col">
        <dt className="text-muted">{label}</dt>
        <dd className="font-semibold wrap-anywhere text-heading">{children}</dd>
      </div>
      <Button
        variant="ghost"
        onClick={onEdit}
        aria-label={`Change: ${label}`}
        className="-my-1.5 -mr-2"
      >
        Change
      </Button>
    </div>
  );
}

function YesNo({ value }: { value: boolean | undefined }) {
  if (value === undefined) return <Minus className="size-4.5" aria-label="Not answered" />;
  const Icon = value ? Check : X;
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon className="size-4.5" aria-hidden="true" />
      {value ? "Yes" : "No"}
    </span>
  );
}
