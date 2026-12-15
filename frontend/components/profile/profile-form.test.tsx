import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MOCK_USERS } from "@/lib/api/mock/mock-users";
import { ApiError } from "@/lib/api";
import { ProfileForm } from "./profile-form";
import { ReadOnlyDetails } from "./read-only-details";

const sam = MOCK_USERS[0]!;
const officer = MOCK_USERS[1]!;

describe("ProfileForm", () => {
  it("validates inline and confirms when saved", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<ProfileForm profile={sam} onSave={onSave} />);

    const email = screen.getByLabelText(/^Email\ address\*?$/);
    await userEvent.clear(email);
    await userEvent.type(email, "not-an-email");
    await userEvent.tab();
    expect(await screen.findByText(/Please enter an email address/)).toBeInTheDocument();

    await userEvent.clear(email);
    await userEvent.type(email, "sam.tan@example.com");
    await userEvent.click(screen.getByRole("radio", { name: "Text message" }));
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Your details have been saved.")).toBeInTheDocument();
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ email: "sam.tan@example.com", preferredContact: "SMS" }),
    );
  });

  it("shows the server's message if saving fails", async () => {
    const onSave = vi
      .fn()
      .mockRejectedValue(new ApiError(501, "Saving your details isn't available yet."));
    render(<ProfileForm profile={sam} onSave={onSave} />);
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("isn't available yet");
  });

  it("doesn't ask officers how to contact them", () => {
    render(<ProfileForm profile={officer} onSave={vi.fn()} />);
    expect(screen.queryByRole("group", { name: /contact you/ })).not.toBeInTheDocument();
  });
});

describe("ReadOnlyDetails", () => {
  it("lists details that can't be changed here, and how to change them", () => {
    render(
      <ReadOnlyDetails
        items={[{ label: "Policy number", value: "POL-1" }]}
        note="Please call us to change these."
      />,
    );
    expect(screen.getByText("Policy number").nextSibling).toHaveTextContent("POL-1");
    expect(screen.getByText("Please call us to change these.")).toBeInTheDocument();
  });
});
