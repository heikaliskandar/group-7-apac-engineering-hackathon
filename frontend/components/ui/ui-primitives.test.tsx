import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Inbox } from "lucide-react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Alert } from "./alert";
import { Badge } from "./badge";
import { Button } from "./button";
import { ChoiceCards } from "./choice-cards";
import { EmptyState } from "./empty-state";
import { FormField } from "./form-field";
import { Modal } from "./modal";
import { ProgressBar } from "./progress-bar";
import { Select } from "./select";
import { Skeleton, SkeletonGroup } from "./skeleton";
import { StatTile } from "./stat-tile";
import { StepProgress } from "./step-progress";
import { TabPanel, Tabs } from "./tabs";

describe("Button", () => {
  it("never submits a form by accident", () => {
    render(<Button>Go</Button>);
    expect(screen.getByRole("button", { name: "Go" })).toHaveAttribute("type", "button");
  });
});

describe("Badge", () => {
  it("shows its text with an optional icon", () => {
    const { container } = render(<Badge icon={Inbox}>Received</Badge>);
    expect(screen.getByText("Received")).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});

describe("Alert", () => {
  it("interrupts for errors and is polite otherwise", () => {
    render(
      <>
        <Alert tone="danger">Broken</Alert>
        <Alert tone="success">Saved</Alert>
      </>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Broken");
    expect(screen.getByRole("status")).toHaveTextContent("Saved");
  });
});

describe("FormField", () => {
  it("links the label and shows the error in a live region", () => {
    render(
      <FormField htmlFor="name" label="Full name" error="Please enter your full name.">
        <input id="name" />
      </FormField>,
    );
    expect(screen.getByLabelText("Full name")).toBeInTheDocument();
    expect(screen.getByText("Please enter your full name.").closest("[aria-live]")).not.toBeNull();
  });
});

describe("ProgressBar", () => {
  it("reports its value to assistive tech, clamped to 0–100", () => {
    render(<ProgressBar value={140} label="Uploading a.jpg" />);
    expect(screen.getByRole("progressbar", { name: "Uploading a.jpg" })).toHaveAttribute(
      "aria-valuenow",
      "100",
    );
  });
});

describe("Skeleton", () => {
  it("announces loading once and hides the placeholder shapes", () => {
    const { container } = render(
      <SkeletonGroup label="Loading claims…">
        <Skeleton />
      </SkeletonGroup>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Loading claims…");
    expect(container.querySelector("[aria-hidden='true']")).not.toBeNull();
  });
});

describe("EmptyState and StatTile", () => {
  it("show a friendly message with the next action, and a labelled number", () => {
    render(
      <>
        <EmptyState icon={Inbox} title="No claims yet" action={<button>Report an incident</button>}>
          Report it here.
        </EmptyState>
        <StatTile icon={Inbox} label="Open claims" value={4} />
      </>,
    );
    expect(screen.getByRole("heading", { name: "No claims yet" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Report an incident" })).toBeInTheDocument();
    expect(screen.getByText("Open claims").parentElement).toHaveTextContent("4Open claims");
  });
});

describe("Select", () => {
  it("is a native select, so the keyboard works out of the box", async () => {
    const onChange = vi.fn();
    render(
      <label>
        Status
        <Select onChange={(event) => onChange(event.target.value)} defaultValue="a">
          <option value="a">A</option>
          <option value="b">B</option>
        </Select>
      </label>,
    );
    await userEvent.selectOptions(screen.getByLabelText("Status"), "b");
    expect(onChange).toHaveBeenCalledWith("b");
  });
});

describe("StepProgress", () => {
  it("says which step you're on in words", () => {
    render(<StepProgress steps={["One", "When and where?", "Three"]} current={1} />);
    expect(screen.getByText(/Step 2 of 3:/).parentElement).toHaveTextContent(
      "Step 2 of 3: When and where?",
    );
  });
});

describe("ChoiceCards", () => {
  function Example() {
    const [value, setValue] = useState<"yes" | "no" | undefined>();
    return (
      <ChoiceCards
        name="hurt"
        legend="Was anyone hurt?"
        options={[
          { value: "yes", label: "Yes" },
          { value: "no", label: "No" },
        ]}
        value={value}
        onChange={setValue}
        error={value ? undefined : "Please tell us if anyone was hurt."}
      />
    );
  }

  it("is a labelled radio group that works with the keyboard", async () => {
    render(<Example />);
    const group = screen.getByRole("group", { name: "Was anyone hurt?" });
    expect(group).toHaveAccessibleDescription("Please tell us if anyone was hurt.");

    await userEvent.click(screen.getByRole("radio", { name: "Yes" }));
    expect(screen.getByRole("radio", { name: "Yes" })).toBeChecked();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "No" })).toBeChecked();
    expect(screen.queryByText("Please tell us if anyone was hurt.")).not.toBeInTheDocument();
  });
});

describe("Tabs", () => {
  function Example() {
    const [value, setValue] = useState<"a" | "b">("a");
    return (
      <>
        <Tabs
          id="t"
          label="Lists"
          value={value}
          onChange={setValue}
          options={[
            { value: "a", label: "First" },
            { value: "b", label: "Second", count: 2 },
          ]}
        />
        <TabPanel id="t" value={value}>
          Panel {value}
        </TabPanel>
      </>
    );
  }

  it("moves between tabs with the arrow keys and labels the panel", async () => {
    render(<Example />);
    await userEvent.tab();
    expect(screen.getByRole("tab", { name: "First" })).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: /Second/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel", { name: /Second/ })).toHaveTextContent("Panel b");
  });
});

describe("Modal", () => {
  it("shows its title and content when open, and closes from the Close button", async () => {
    const onClose = vi.fn();
    render(
      <Modal open title="Approve this claim?" onClose={onClose}>
        Body
      </Modal>,
    );
    expect(screen.getByRole("dialog", { name: "Approve this claim?" })).toHaveTextContent("Body");
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalled();
  });
});

describe("Required marks", () => {
  it("show a visible * on required fields and questions, and mark the inputs required", () => {
    render(
      <>
        <FormField htmlFor="who" label="Full name" required>
          <input id="who" aria-required="true" />
        </FormField>
        <ChoiceCards
          name="hurt2"
          legend="Was anyone hurt?"
          required
          options={[{ value: "yes", label: "Yes" }]}
          value={undefined}
          onChange={() => {}}
        />
      </>,
    );
    expect(screen.getByText("Full name").textContent).toBe("Full name*");
    expect(screen.getByRole("textbox", { name: "Full name" })).toHaveAttribute(
      "aria-required",
      "true",
    );
    expect(screen.getByRole("group", { name: "Was anyone hurt?" })).toHaveTextContent(
      "Was anyone hurt?*",
    );
    expect(screen.getByRole("radio", { name: "Yes" })).toBeRequired();
  });
});
