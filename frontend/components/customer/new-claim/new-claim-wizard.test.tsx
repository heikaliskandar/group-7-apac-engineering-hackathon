import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetDb } from "@/lib/api/mock/mock-db";
import { loadDraft } from "@/lib/claims/draft";
import { renderWithQuery } from "@/test/render";
import { signInAs } from "@/test/session";
import { NewClaimWizard } from "./new-claim-wizard";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const next = () => userEvent.click(screen.getByRole("button", { name: /Continue/ }));

describe("NewClaimWizard", () => {
  beforeEach(() => {
    localStorage.clear();
    resetDb();
    signInAs("sam");
  });

  it("walks through every step, saves a draft, and shows the claim number at the end", async () => {
    renderWithQuery(<NewClaimWizard />);

    expect(screen.getByText(/Step 1 of 5:/).parentElement).toHaveTextContent("What happened?");
    await next();
    expect(await screen.findByText("Please choose what happened.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: /Car park collision/ }));
    // The error clears as soon as they answer.
    expect(screen.queryByText("Please choose what happened.")).not.toBeInTheDocument();
    await next();

    expect(await screen.findByText(/Step 2 of 5:/)).toBeInTheDocument();
    await next();
    expect(await screen.findByText("Please add the date of the incident.")).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/^Date\*?$/), "2026-12-01");
    expect(screen.queryByText("Please add the date of the incident.")).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/^Time\ \(optional\)\*?$/), "09:30");
    await userEvent.type(screen.getByLabelText(/^Where\*?$/), "Pavilion KL car park");
    await next();

    expect(await screen.findByText("Question 1 of 4")).toBeInTheDocument();
    expect(loadDraft("sam")?.values.location).toBe("Pavilion KL car park");
    await userEvent.click(screen.getByRole("radio", { name: "No" }));
    await next();
    await userEvent.click(await screen.findByRole("radio", { name: "Yes" }));
    await next();
    await userEvent.click(await screen.findByRole("radio", { name: /Moderate/ }));
    await next();
    await userEvent.type(
      await screen.findByLabelText(/^What\ happened,\ in\ your\ own\ words\*?$/),
      "A car reversed into my front bumper and drove off.",
    );
    await next();

    expect(await screen.findByText(/Step 4 of 5:/)).toBeInTheDocument();
    await next();
    expect(await screen.findByText(/Step 5 of 5:/)).toBeInTheDocument();
    expect(screen.getByText("Pavilion KL car park")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Send my claim/ }));

    expect(
      await screen.findByRole("heading", { name: "Your claim has been sent" }),
    ).toBeInTheDocument();
    expect(screen.getByText("CLM-0007")).toBeInTheDocument();
    expect(loadDraft("sam")).toBeNull();
  });
});
