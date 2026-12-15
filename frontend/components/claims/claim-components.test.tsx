import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockApi } from "@/lib/api/mock/mock-api";
import { resetDb } from "@/lib/api/mock/mock-db";
import type { UploadedFile } from "@/lib/claims/documents";
import type { ClaimDetail } from "@/lib/claims/types";
import { renderWithQuery } from "@/test/render";
import { signInAs } from "@/test/session";
import { PriorityBadge, StatusBadge } from "./claim-badges";
import { ClaimTimeline } from "./claim-timeline";
import { DecisionPanel } from "./decision-panel";
import { DocumentViewer } from "./document-viewer";
import { FileUpload } from "./file-upload";
import { StatusTracker } from "./status-tracker";

const noName = () => "";

async function seedClaim(id: string, as = "officer1"): Promise<ClaimDetail> {
  signInAs(as);
  return mockApi.getClaim(id);
}

describe("StatusBadge and PriorityBadge", () => {
  it("word the status for each audience, always with text", () => {
    render(
      <>
        <StatusBadge status="INFO_REQUESTED" audience="customer" />
        <StatusBadge status="INFO_REQUESTED" audience="officer" />
        <PriorityBadge priority="HIGH" />
      </>,
    );
    expect(screen.getByText("We need your answer")).toBeInTheDocument();
    expect(screen.getByText("Info requested")).toBeInTheDocument();
    expect(screen.getByText("High")).toHaveTextContent("High priority");
  });
});

describe("StatusTracker and ClaimTimeline", () => {
  beforeEach(() => resetDb());

  it("show where the claim is and who did what", async () => {
    const claim = await seedClaim("3", "sam");
    render(
      <>
        <StatusTracker claim={claim} />
        <ClaimTimeline claim={claim} audience="customer" />
      </>,
    );
    const progress = screen.getByRole("list", { name: "Claim progress" });
    expect(
      within(progress)
        .getByText(/We need your answer/)
        .closest("li"),
    ).toHaveAttribute("aria-current", "step");
    // Customers see "You" for their own actions and the officer's name for theirs.
    expect(screen.getAllByText(/^You ·/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Officer Lee ·/).length).toBeGreaterThan(0);
  });
});

describe("DocumentViewer", () => {
  it("opens photos in a dialog and moves between them", async () => {
    render(
      <DocumentViewer
        urls={["/uploads/front.jpg", "/uploads/back.jpg", "/uploads/report.pdf"]}
        emptyText="Nothing yet"
      />,
    );
    expect(screen.getByText("report.pdf")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /front\.jpg/ }));
    const dialog = screen.getByRole("dialog", { name: "front.jpg" });
    expect(within(dialog).getByText("Photo 1 of 2")).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Next" }));
    expect(screen.getByRole("dialog", { name: "back.jpg" })).toBeInTheDocument();
  });

  it("says when nothing is attached", () => {
    render(<DocumentViewer urls={[]} emptyText="You didn't add any photos." />);
    expect(screen.getByText("You didn't add any photos.")).toBeInTheDocument();
  });
});

describe("FileUpload", () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => "blob:preview");
    URL.revokeObjectURL = vi.fn();
  });

  it("states the rules up front, uploads with progress, and lets you remove files", async () => {
    let resolve: (file: UploadedFile) => void = () => {};
    const upload = vi.fn((_file: File, options: { onProgress?: (p: number) => void }) => {
      options.onProgress?.(40);
      return new Promise<UploadedFile>((done) => (resolve = done));
    });
    const onAdd = vi.fn();
    const { rerender } = render(
      <FileUpload files={[]} upload={upload} onAdd={onAdd} onRemove={vi.fn()} />,
    );

    expect(screen.getByText(/up to 5 MB each/)).toBeInTheDocument();
    const file = new File(["x"], "dent.jpg", { type: "image/jpeg" });
    await userEvent.upload(screen.getByLabelText(/^Choose\ files\*?$/), file);

    expect(await screen.findByRole("progressbar", { name: "Uploading dent.jpg" })).toHaveAttribute(
      "aria-valuenow",
      "40",
    );
    resolve({ url: "/uploads/dent.jpg", name: "dent.jpg", size: 1, type: "image/jpeg" });
    await waitFor(() => expect(onAdd).toHaveBeenCalled());

    const onRemove = vi.fn();
    rerender(
      <FileUpload
        files={[onAdd.mock.calls[0]![0]]}
        upload={upload}
        onAdd={onAdd}
        onRemove={onRemove}
      />,
    );
    expect(screen.getByText("Uploaded")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Remove dent.jpg" }));
    expect(onRemove).toHaveBeenCalledWith("/uploads/dent.jpg");
  });

  it("explains why a file can't be added", async () => {
    render(<FileUpload files={[]} upload={vi.fn()} onAdd={vi.fn()} onRemove={vi.fn()} />);
    const input = screen.getByLabelText(/^Choose\ files\*?$/);
    await userEvent.upload(
      input,
      new File(["x"], "virus.exe", { type: "application/x-msdownload" }),
      { applyAccept: false },
    );
    expect(screen.getByText(/virus\.exe can't be added/)).toBeInTheDocument();
  });
});

describe("DecisionPanel", () => {
  beforeEach(() => resetDb());

  it("offers only valid actions: a new claim can only be started", async () => {
    const claim = await seedClaim("1");
    renderWithQuery(
      <DecisionPanel claim={claim} officer={{ id: "2", role: "OFFICER" }} officerName={noName} />,
    );
    expect(screen.getByRole("button", { name: "Start review" })).toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: /Approve/ })).not.toBeInTheDocument();
  });

  it("needs a reason and a confirmation before rejecting, and sends once", async () => {
    const claim = await seedClaim("6", "officer2");
    const spy = vi.spyOn(mockApi, "performAction");
    renderWithQuery(
      <DecisionPanel claim={claim} officer={{ id: "3", role: "OFFICER" }} officerName={noName} />,
    );

    await userEvent.click(screen.getByRole("radio", { name: /Reject/ }));
    await userEvent.click(screen.getByRole("button", { name: "Review decision" }));
    expect(screen.getByText("Please give a reason. The customer will see it.")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await userEvent.type(
      screen.getByLabelText(/^Reason\ for\ rejecting\*?$/),
      "Not covered by your policy.",
    );
    await userEvent.click(screen.getByRole("button", { name: "Review decision" }));
    const dialog = screen.getByRole("dialog", { name: "Reject this claim?" });
    expect(dialog).toHaveTextContent("Not covered by your policy.");

    const confirm = within(dialog).getByRole("button", { name: "Yes, reject claim" });
    await userEvent.dblClick(confirm);
    expect(await screen.findByText(/Claim rejected/)).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });

  it("explains why another officer's claim can't be decided", async () => {
    const claim = await seedClaim("6");
    renderWithQuery(
      <DecisionPanel
        claim={claim}
        officer={{ id: "2", role: "OFFICER" }}
        officerName={() => "Officer Wong"}
      />,
    );
    expect(screen.getByText(/Officer Wong is handling this claim/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Review decision" })).not.toBeInTheDocument();
  });
});
