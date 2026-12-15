import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ROUTES } from "@/lib/site";
import { SignInForm } from "./sign-in-form";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

describe("SignInForm", () => {
  beforeEach(() => push.mockReset());

  it("asks for both fields when submitted empty", async () => {
    render(<SignInForm />);
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Enter your username.")).toBeInTheDocument();
    expect(screen.getByText("Enter your password.")).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("sends a customer to the incident form", async () => {
    render(<SignInForm />);
    await userEvent.type(screen.getByLabelText("Username"), "sam");
    await userEvent.type(screen.getByLabelText("Password"), "password");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await vi.waitFor(() => expect(push).toHaveBeenCalledWith(ROUTES.newClaim));
  });

  it("fills the form from a demo account and sends an officer to the queue", async () => {
    render(<SignInForm />);
    await userEvent.click(screen.getByRole("button", { name: "officer1" }));

    expect(screen.getByLabelText("Username")).toHaveValue("officer1");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await vi.waitFor(() => expect(push).toHaveBeenCalledWith(ROUTES.officerQueue));
  });

  it("shows an error and clears the password when the details are wrong", async () => {
    render(<SignInForm />);
    await userEvent.type(screen.getByLabelText("Username"), "sam");
    await userEvent.type(screen.getByLabelText("Password"), "wrong");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("don't match");
    expect(screen.getByLabelText("Password")).toHaveValue("");
    expect(push).not.toHaveBeenCalled();
  });

  it("toggles password visibility", async () => {
    render(<SignInForm />);
    const password = screen.getByLabelText("Password");
    expect(password).toHaveAttribute("type", "password");

    await userEvent.click(screen.getByRole("button", { name: "Show" }));
    expect(password).toHaveAttribute("type", "text");
  });
});
