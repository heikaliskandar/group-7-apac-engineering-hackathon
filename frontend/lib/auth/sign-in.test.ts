import { beforeEach, describe, expect, it } from "vitest";
import { resetDb } from "@/lib/api/mock/mock-db";
import { DEMO_PASSWORD } from "./demo-accounts";
import { getSession } from "./session";
import { INVALID_CREDENTIALS, signIn } from "./sign-in";

describe("signIn (demo accounts)", () => {
  beforeEach(() => resetDb());

  it("signs a customer in and remembers who they are", async () => {
    await expect(signIn({ username: "sam", password: DEMO_PASSWORD })).resolves.toEqual({
      ok: true,
      role: "CUSTOMER",
    });
    expect(getSession()).toEqual({
      id: "1",
      username: "sam",
      role: "CUSTOMER",
      fullName: "Sam Tan",
    });
  });

  it("signs an officer in, ignoring case and spaces in the username", async () => {
    await expect(signIn({ username: " Officer1 ", password: DEMO_PASSWORD })).resolves.toEqual({
      ok: true,
      role: "OFFICER",
    });
  });

  it("rejects a wrong password", async () => {
    await expect(signIn({ username: "sam", password: "nope" })).resolves.toEqual({
      ok: false,
      error: INVALID_CREDENTIALS,
    });
  });

  it("rejects an unknown user", async () => {
    await expect(signIn({ username: "nobody", password: DEMO_PASSWORD })).resolves.toEqual({
      ok: false,
      error: INVALID_CREDENTIALS,
    });
  });
});
