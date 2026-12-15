import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { mockApi } from "@/lib/api/mock/mock-api";
import { resetDb } from "@/lib/api/mock/mock-db";
import { signInAs } from "@/test/session";
import { NotificationBell } from "./notification-bell";

function renderBell() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <NotificationBell />
    </QueryClientProvider>,
  );
  return client;
}

describe("NotificationBell (mock API, Sam's seed claims)", () => {
  beforeEach(() => {
    resetDb();
    signInAs("sam");
  });

  it("shows the unread count and lists officer updates that link to the claim", async () => {
    renderBell();
    const bell = await screen.findByRole("button", { name: /Notifications, \d+ unread/ });

    await userEvent.click(bell);
    const list = screen.getByRole("list");
    const question = within(list).getByRole("link", { name: /More information requested/ });
    expect(question).toHaveAttribute("href", "/claims/3");
    // No toasts for updates that were already there when the page opened.
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("marks everything read", async () => {
    renderBell();
    await userEvent.click(await screen.findByRole("button", { name: /unread/ }));
    await userEvent.click(screen.getByRole("button", { name: "Mark all read" }));
    expect(await screen.findByRole("button", { name: "Notifications" })).toBeInTheDocument();
  });

  it("drops the count by one when a single update is opened", async () => {
    renderBell();
    const bell = await screen.findByRole("button", { name: /Notifications, \d+ unread/ });
    const before = Number(/(\d+) unread/.exec(bell.getAttribute("aria-label")!)![1]);

    await userEvent.click(bell);
    await userEvent.click(screen.getByRole("link", { name: /More information requested/ }));

    const after = before - 1;
    expect(
      await screen.findByRole("button", {
        name: after ? `Notifications, ${after} unread` : "Notifications",
      }),
    ).toBeInTheDocument();
    // The server agrees, so the next check doesn't bring it back.
    expect((await mockApi.getNotifications()).unreadCount).toBe(after);
  });

  it("pops up a toast when an officer acts on a claim", async () => {
    const client = renderBell();
    await screen.findByRole("button", { name: /unread/ });

    // An officer (in another tab) picks up Sam's new claim 1.
    signInAs("officer1");
    await mockApi.performAction("1", { action: "TAKE_ON" });
    signInAs("sam");

    await act(() => client.refetchQueries({ queryKey: ["notifications"] }));
    expect(await screen.findByRole("status")).toHaveTextContent("Officer assigned");
  });
});
