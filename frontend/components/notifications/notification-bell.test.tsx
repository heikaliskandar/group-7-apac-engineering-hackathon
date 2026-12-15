import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor, within } from "@testing-library/react";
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
    // The toast area is always there; wait for the toast itself to arrive.
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Officer assigned"));
  });
});

describe("NotificationBell for officers (mock API)", () => {
  beforeEach(() => {
    resetDb();
    signInAs("officer1");
  });

  it("lists Sam's new claim and links to the officer's claim page", async () => {
    renderBell();
    await userEvent.click(await screen.findByRole("button", { name: /Notifications, 1 unread/ }));
    const link = within(screen.getByRole("list")).getAllByRole("link", { name: /New claim/ })[0]!;
    expect(link).toHaveAttribute("href", "/officer/claims/1");
  });

  it("pops up a toast when the customer answers the officer's question", async () => {
    const client = renderBell();
    await screen.findByRole("button", { name: /unread/ });

    // Sam (in another tab) answers Officer Lee's question on claim 3.
    signInAs("sam");
    await mockApi.replyToClaim("3", "Here is the close-up photo.");
    signInAs("officer1");

    await act(() => client.refetchQueries({ queryKey: ["notifications"] }));
    const toast = screen.getByRole("status");
    await waitFor(() => expect(toast).toHaveTextContent("Customer replied"));
    expect(within(toast).getByRole("link", { name: "Customer replied" })).toHaveAttribute(
      "href",
      "/officer/claims/3",
    );
  });
});
