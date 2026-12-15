import { z } from "zod";
import { api } from "@/lib/api";
import type { Role } from "@/lib/users/types";
import { startSession } from "./session";

export const signInSchema = z.object({
  username: z.string().trim().min(1, "Please enter your username."),
  password: z.string().min(1, "Please enter your password."),
});

export type SignInValues = z.infer<typeof signInSchema>;

export type SignInResult = { ok: true; role: Role } | { ok: false; error: string };

export const INVALID_CREDENTIALS =
  "That username and password don't match. Check them and try again.";

/** Checks the username and password with the API and starts the session. */
export async function signIn({ username, password }: SignInValues): Promise<SignInResult> {
  const key = username.trim().toLowerCase();
  const result = await api.signIn(key, password);
  if (!result) return { ok: false, error: INVALID_CREDENTIALS };

  startSession({ ...result.identity, username: key, token: result.token });
  return { ok: true, role: result.identity.role };
}
