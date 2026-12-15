"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Save } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ChoiceCards } from "@/components/ui/choice-cards";
import { fieldDescribedBy, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { RequiredNote } from "@/components/ui/required-mark";
import { errorMessage } from "@/lib/api";
import {
  PREFERRED_CONTACT_LABELS,
  profileUpdateSchema,
  type PreferredContact,
  type Profile,
  type ProfileUpdate,
} from "@/lib/users/types";

const CONTACT_OPTIONS = (Object.keys(PREFERRED_CONTACT_LABELS) as PreferredContact[]).map(
  (value) => ({ value, label: PREFERRED_CONTACT_LABELS[value] }),
);

export interface ProfileFormProps {
  profile: Profile;
  /** Saves the changes; resolves when saved, rejects with an ApiError if not. */
  onSave: (values: ProfileUpdate) => Promise<unknown>;
}

/**
 * The details a person can change: name, email, phone, and (customers) how to contact them.
 * Validates as you go, and confirms with "Your details have been saved." when done.
 */
export function ProfileForm({ profile, onSave }: ProfileFormProps) {
  const isCustomer = profile.role === "CUSTOMER";
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileUpdate>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      fullName: profile.fullName,
      email: profile.email,
      phone: profile.phone ?? "",
      preferredContact: profile.preferredContact ?? undefined,
    },
    mode: "onTouched",
  });

  // "Saved" shows until the next edit.
  const [saved, setSaved] = useState(false);

  async function save(values: ProfileUpdate) {
    setSaved(false);
    try {
      await onSave(values);
      reset(values);
      setSaved(true);
    } catch (error) {
      setError("root", { message: errorMessage(error) });
    }
  }

  return (
    <form onSubmit={handleSubmit(save)} noValidate className="flex flex-col gap-5">
      <RequiredNote />
      <FormField htmlFor="profile-name" label="Full name" required error={errors.fullName?.message}>
        <Input
          id="profile-name"
          aria-required="true"
          autoComplete="name"
          aria-invalid={Boolean(errors.fullName)}
          aria-describedby={fieldDescribedBy("profile-name", { error: errors.fullName })}
          {...register("fullName")}
        />
      </FormField>

      <FormField
        htmlFor="profile-email"
        label="Email address"
        required
        error={errors.email?.message}
      >
        <Input
          id="profile-email"
          aria-required="true"
          type="email"
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={fieldDescribedBy("profile-email", { error: errors.email })}
          {...register("email")}
        />
      </FormField>

      <FormField
        htmlFor="profile-phone"
        label="Phone number (optional)"
        hint="Include the country code, like +60."
        error={errors.phone?.message}
      >
        <Input
          id="profile-phone"
          type="tel"
          autoComplete="tel"
          aria-invalid={Boolean(errors.phone)}
          aria-describedby={fieldDescribedBy("profile-phone", { hint: true, error: errors.phone })}
          {...register("phone")}
        />
      </FormField>

      {isCustomer && (
        <Controller
          control={control}
          name="preferredContact"
          render={({ field }) => (
            <ChoiceCards
              name={field.name}
              legend="How should we contact you about claims? (optional)"
              columns={3}
              options={CONTACT_OPTIONS}
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      )}

      <div aria-live="polite">
        {errors.root?.message && <Alert tone="danger">{errors.root.message}</Alert>}
        {saved && !isDirty && <Alert tone="success">Your details have been saved.</Alert>}
      </div>

      <div>
        <Button type="submit" size="lg" disabled={isSubmitting} className="w-full sm:w-auto">
          <Save className="size-5" aria-hidden="true" />
          {isSubmitting ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
