import { describe, expect, it } from "vitest";
import { DEMO_PASSWORD } from "./demo-accounts";
import { INVALID_CREDENTIALS, signIn } from "./sign-in";

describe("signIn (demo accounts)", () => {
  it("signs a customer in", async () => {
    await expect(signIn({ username: "sam", password: DEMO_PASSWORD })).resolves.toEqual({
      ok: true,
      role: "CUSTOMER",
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
