import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { createMockSource } from "@/lib/notifications/source";
import { NotificationBell } from "./notification-bell";

describe("NotificationBell", () => {
  it("shows a toast and an unread badge when a status changes", async () => {
    const source = createMockSource();
    render(<NotificationBell role="CUSTOMER" source={source} />);
    expect(screen.getByRole("button", { name: "Notifications" })).toBeInTheDocument();

    act(() => source.simulateNext?.("CUSTOMER"));

    expect(screen.getByRole("status")).toHaveTextContent("An officer is reviewing your claim");
    expect(screen.getByRole("button", { name: "Notifications, 1 unread" })).toBeInTheDocument();
  });

  it("lists notifications in the dropdown and marks them read", async () => {
    const source = createMockSource();
    render(<NotificationBell role="OFFICER" source={source} />);

    await userEvent.click(screen.getByRole("button", { name: "Notifications" }));
    expect(screen.getByText("You're all caught up.")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Simulate update" }));
    expect(screen.getByRole("list")).toHaveTextContent("New claim submitted");

    await userEvent.click(screen.getByRole("button", { name: "Mark all read" }));
    expect(screen.getByRole("button", { name: "Notifications" })).toBeInTheDocument();
  });

  it("hides the simulate button for a real (non-mock) source", async () => {
    render(<NotificationBell role="CUSTOMER" source={{ subscribe: () => () => {} }} />);
    await userEvent.click(screen.getByRole("button", { name: "Notifications" }));
    expect(screen.queryByRole("button", { name: "Simulate update" })).not.toBeInTheDocument();
  });
});
