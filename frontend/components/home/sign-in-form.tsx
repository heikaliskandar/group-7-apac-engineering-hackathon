"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState, type KeyboardEvent } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { fieldDescribedBy, FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { DEMO_PASSWORD, HOME_FOR_ROLE } from "@/lib/auth/demo-accounts";
import { signIn, signInSchema, type SignInValues } from "@/lib/auth/sign-in";
import { DemoAccountsHint } from "./demo-accounts-hint";

export function SignInForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    setFocus,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { username: "", password: "" },
    mode: "onTouched",
  });

  async function onSubmit(values: SignInValues) {
    setFormError(null);
    const result = await signIn(values);

    if (!result.ok) {
      setFormError(result.error);
      setValue("password", "");
      setFocus("password");
      return;
    }
    // Drop anything cached for a previous user in this tab.
    queryClient.clear();
    router.push(HOME_FOR_ROLE[result.role]);
  }

  function fillDemoAccount(username: string) {
    setValue("username", username);
    setValue("password", DEMO_PASSWORD);
    clearErrors();
    setFormError(null);
  }

  function updateCapsLock(event: KeyboardEvent<HTMLInputElement>) {
    setCapsLockOn(event.getModifierState("CapsLock"));
  }

  const passwordField = register("password");

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      <div className="mb-1">
        <span className="text-xs font-semibold tracking-widest text-muted uppercase">
          Claims portal
        </span>
        <h1 className="mt-1.5 text-[28px] font-semibold md:text-[32px]">Sign in</h1>
      </div>

      {formError && (
        <p role="alert" className="border-l-3 border-danger bg-danger/8 px-3 py-2.5 text-[13px]">
          {formError}
        </p>
      )}

      <FormField htmlFor="username" label="Username" required error={errors.username?.message}>
        <Input
          id="username"
          aria-required="true"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={Boolean(errors.username)}
          aria-describedby={fieldDescribedBy("username", { error: errors.username })}
          {...register("username")}
        />
      </FormField>

      <FormField
        htmlFor="password"
        label="Password"
        required
        error={errors.password?.message}
        hint={capsLockOn ? "Caps Lock is on." : undefined}
        labelAction={
          <button
            type="button"
            onClick={() => setShowPassword((shown) => !shown)}
            className="cursor-pointer text-[13px] font-medium text-muted hover:text-text hover:underline"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        }
      >
        <Input
          id="password"
          aria-required="true"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          aria-invalid={Boolean(errors.password)}
          aria-describedby={fieldDescribedBy("password", {
            hint: capsLockOn,
            error: errors.password,
          })}
          onKeyDown={updateCapsLock}
          onKeyUp={updateCapsLock}
          {...passwordField}
          onBlur={(event) => {
            setCapsLockOn(false);
            passwordField.onBlur(event);
          }}
        />
      </FormField>

      <Button type="submit" size="lg" className="mt-1" disabled={isSubmitting}>
        {isSubmitting ? "Signing in…" : "Sign in"}
      </Button>

      <p className="-mt-1 text-[13px] text-muted">
        Need access? Contact your claims administrator.
      </p>

      <DemoAccountsHint onSelect={fillDemoAccount} />
    </form>
  );
}
