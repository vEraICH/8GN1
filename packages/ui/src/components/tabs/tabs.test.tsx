import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

const three = (props: React.ComponentProps<typeof Tabs> = {}, list: React.ComponentProps<typeof TabsList> = {}, middleDisabled = false) => (
  <Tabs defaultValue="one" {...props}>
    <TabsList aria-label="Parts" {...list}>
      <TabsTrigger value="one">One</TabsTrigger>
      <TabsTrigger value="two" disabled={middleDisabled}>
        Two
      </TabsTrigger>
      <TabsTrigger value="three">Three</TabsTrigger>
    </TabsList>
    <TabsContent value="one">Body one</TabsContent>
    <TabsContent value="two">Body two</TabsContent>
    <TabsContent value="three">Body three</TabsContent>
  </Tabs>
);
const tab = (name: string) => screen.getByRole("tab", { name });

describe("Tabs", () => {
  it("switches the visible panel when a trigger is activated", async () => {
    const user = userEvent.setup();
    render(three());
    expect(screen.getByText("Body one")).toBeVisible();
    await user.click(tab("Three"));
    expect(screen.getByText("Body three")).toBeVisible();
    expect(screen.queryByText("Body one")).toBeNull();
  });

  it("says what it is to a screen reader", () => {
    render(three());
    expect(screen.getByRole("tablist", { name: "Parts" })).toHaveAttribute("aria-orientation", "horizontal");
    expect(tab("One")).toHaveAttribute("aria-selected", "true");
    expect(tab("Two")).toHaveAttribute("aria-selected", "false");
    const panel = screen.getByRole("tabpanel");
    expect(panel).toHaveAttribute("aria-labelledby", tab("One").id);
    expect(tab("One")).toHaveAttribute("aria-controls", panel.id);
    expect(panel).toHaveAccessibleName("One");
  });

  it("lets Tab reach the selected tab only", () => {
    render(three({ defaultValue: "two" }));
    expect(tab("One")).toHaveAttribute("tabindex", "-1");
    expect(tab("Two")).toHaveAttribute("tabindex", "0");
    expect(tab("Three")).toHaveAttribute("tabindex", "-1");
  });

  it("lets Tab reach the first tab while none is selected", () => {
    render(three({ defaultValue: undefined }, {}, false));
    expect(tab("One")).toHaveAttribute("tabindex", "0");
    expect(tab("Two")).toHaveAttribute("tabindex", "-1");
    expect(screen.queryByRole("tabpanel")).toBeNull();
  });

  it("moves with the arrow keys and selects as it goes", async () => {
    const user = userEvent.setup();
    render(three());
    tab("One").focus();
    await user.keyboard("{ArrowRight}");
    expect(tab("Two")).toHaveFocus();
    expect(screen.getByText("Body two")).toBeVisible();
    await user.keyboard("{ArrowLeft}");
    expect(tab("One")).toHaveFocus();
    expect(screen.getByText("Body one")).toBeVisible();
  });

  it("goes round at the ends, and stops there when loop is off", async () => {
    const user = userEvent.setup();
    const { unmount } = render(three());
    tab("One").focus();
    await user.keyboard("{ArrowLeft}");
    expect(tab("Three")).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(tab("One")).toHaveFocus();
    unmount();
    render(three({}, { loop: false }));
    tab("One").focus();
    await user.keyboard("{ArrowLeft}");
    expect(tab("One")).toHaveFocus();
  });

  it("goes to the first and the last with Home and End", async () => {
    const user = userEvent.setup();
    render(three({ defaultValue: "two" }));
    tab("Two").focus();
    await user.keyboard("{End}");
    expect(tab("Three")).toHaveFocus();
    await user.keyboard("{Home}");
    expect(tab("One")).toHaveFocus();
  });

  it("passes over a disabled tab, and a press on it does nothing", async () => {
    const user = userEvent.setup();
    render(three({}, {}, true));
    tab("One").focus();
    await user.keyboard("{ArrowRight}");
    expect(tab("Three")).toHaveFocus();
    await user.click(tab("Two"));
    expect(screen.getByText("Body three")).toBeVisible();
    expect(tab("Two")).toHaveAttribute("data-disabled");
  });

  it("uses up and down when vertical, and ignores left and right", async () => {
    const user = userEvent.setup();
    render(three({ orientation: "vertical" }));
    tab("One").focus();
    await user.keyboard("{ArrowRight}");
    expect(tab("One")).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(tab("Two")).toHaveFocus();
    await user.keyboard("{ArrowUp}");
    expect(tab("One")).toHaveFocus();
  });

  it("swaps left and right in a page written right to left", async () => {
    const user = userEvent.setup();
    render(<div dir="rtl">{three()}</div>);
    tab("One").focus();
    await user.keyboard("{ArrowLeft}");
    expect(tab("Two")).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(tab("One")).toHaveFocus();
  });

  it("in manual mode, moves focus without selecting until Enter or Space", async () => {
    const user = userEvent.setup();
    render(three({ activationMode: "manual" }));
    tab("One").focus();
    await user.keyboard("{ArrowRight}");
    expect(tab("Two")).toHaveFocus();
    expect(screen.getByText("Body one")).toBeVisible();
    await user.keyboard("{Enter}");
    expect(screen.getByText("Body two")).toBeVisible();
    await user.keyboard("{ArrowRight}");
    await user.keyboard(" ");
    expect(screen.getByText("Body three")).toBeVisible();
  });

  it("leaves the state to the caller when value is given", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const { rerender } = render(three({ defaultValue: undefined, value: "one", onValueChange }));
    await user.click(tab("Two"));
    expect(onValueChange).toHaveBeenCalledWith("two");
    expect(screen.getByText("Body one")).toBeVisible();
    rerender(three({ defaultValue: undefined, value: "two", onValueChange }));
    expect(screen.getByText("Body two")).toBeVisible();
  });

  it("does not call onValueChange for the tab that is already selected", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(three({ onValueChange }));
    await user.click(tab("One"));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("keeps a panel in the page, hidden, with forceMount", () => {
    render(
      <Tabs defaultValue="one">
        <TabsList>
          <TabsTrigger value="one">One</TabsTrigger>
          <TabsTrigger value="two">Two</TabsTrigger>
        </TabsList>
        <TabsContent value="one">Body one</TabsContent>
        <TabsContent value="two" forceMount>
          Body two
        </TabsContent>
      </Tabs>,
    );
    const hidden = screen.getByText("Body two");
    expect(hidden).not.toBeVisible();
    expect(hidden).toHaveAttribute("data-state", "inactive");
  });

  it("makes ids that hold for a value with spaces, and keeps two sets apart", () => {
    render(
      <>
        <Tabs defaultValue="first one">
          <TabsList>
            <TabsTrigger value="first one">A</TabsTrigger>
          </TabsList>
          <TabsContent value="first one">Body A</TabsContent>
        </Tabs>
        <Tabs defaultValue="first one">
          <TabsList>
            <TabsTrigger value="first one">B</TabsTrigger>
          </TabsList>
          <TabsContent value="first one">Body B</TabsContent>
        </Tabs>
      </>,
    );
    expect(tab("A").id).not.toMatch(/\s/);
    expect(tab("A").id).not.toBe(tab("B").id);
    expect(screen.getByText("Body B")).toHaveAttribute("aria-labelledby", tab("B").id);
  });

  it("refuses a part outside Tabs, with a message that says so", () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<TabsTrigger value="x">X</TabsTrigger>)).toThrow("must be inside <Tabs>");
    quiet.mockRestore();
  });
});

describe("Tabs follow the foundations", () => {
  it("gives a tab the small step, the medium weight, a focus ring and a touch area", () => {
    render(three());
    expect(tab("One")).toHaveClass("text-small", "font-medium", "focus-ring", "touch-area");
    expect(tab("One").className).not.toMatch(/\b(h-\d|control-|text-sm\b|ring-)/);
  });

  it("gives a panel the small step and the muted role", () => {
    render(three());
    expect(screen.getByRole("tabpanel")).toHaveClass("text-small", "role-subtle");
  });

  it("writes each name on its element, with no value", () => {
    const { container } = render(three());
    for (const name of ["tabs", "tabs-list", "tabs-trigger", "tabs-content"]) {
      expect(container.querySelector(`[data-8gn1-${name}]`)?.getAttribute(`data-8gn1-${name}`)).toBe("");
    }
  });
});
