import { fireEvent, render, screen } from "@testing-library/react";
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

  // #643: a stop that cannot take the focus left the row without one.
  it.each([
    ["the selected tab is disabled", { value: "two" }, true],
    ["no tab has the value", { value: "nothing" }, false],
    ["nothing is selected", { defaultValue: undefined }, false],
  ])("lets the Tab key reach the first usable tab when %s, and selects nothing", async (_, props, middleDisabled) => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <>
        <button type="button">Before</button>
        {three({ ...props, onValueChange }, {}, middleDisabled)}
      </>,
    );
    screen.getByRole("button", { name: "Before" }).focus();
    await user.tab();
    expect(tab("One")).toHaveFocus();
    expect(onValueChange).not.toHaveBeenCalled();
    await user.keyboard("{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("one");
  });

  it("moves the stop when a tab is disabled, enabled, added or removed, and when a fieldset is", async () => {
    const tabs = (off: boolean, names: string[], fieldset = false) => (
      <fieldset disabled={fieldset}>
        <Tabs value="two">
          <TabsList aria-label="Parts">
            {names.map((name) => (
              <TabsTrigger key={name} value={name} disabled={off && name === "two"}>
                {name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </fieldset>
    );
    const stops = () => screen.getAllByRole("tab").filter((t) => t.tabIndex === 0).map((t) => t.textContent);
    const { rerender } = render(tabs(false, ["one", "two"]));
    expect(stops()).toEqual(["two"]);
    rerender(tabs(true, ["one", "two"]));
    expect(stops()).toEqual(["one"]);
    rerender(tabs(false, ["one", "two"]));
    expect(stops()).toEqual(["two"]);
    rerender(tabs(false, ["one", "three"]));
    expect(stops()).toEqual(["one"]);
    rerender(tabs(false, ["one", "two", "three"]));
    expect(stops()).toEqual(["two"]);
    rerender(tabs(false, ["one", "two"], true));
    await vi.waitFor(() => expect(stops()).toEqual([]));
    rerender(tabs(false, ["one", "two"]));
    await vi.waitFor(() => expect(stops()).toEqual(["two"]));
  });

  it("selects nothing when the app's own focus() reaches a tab from outside, and selects by a press", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(three({ onValueChange }));
    tab("Three").focus();
    expect(onValueChange).not.toHaveBeenCalled();
    await user.click(tab("Three"));
    expect(onValueChange).toHaveBeenCalledWith("three");
  });

  it("selects by a click with nothing before it, as a screen reader may press", () => {
    const onValueChange = vi.fn();
    render(three({ onValueChange, activationMode: "manual" }));
    fireEvent.click(tab("Three"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("three");
  });

  // The mouse asks when it goes down; the focus and the click that follow it are the same press.
  it("asks the app once for a press while another tab of the row has the focus, in automatic mode", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(three({ value: "one", onValueChange }));
    tab("One").focus();
    await user.click(tab("Three"));
    expect(tab("Three")).toHaveFocus();
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("three");
  });

  it("selects nothing by a press that your own onMouseDown has refused", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(
      <Tabs defaultValue="one" onValueChange={onValueChange}>
        <TabsList aria-label="Parts">
          <TabsTrigger value="one">One</TabsTrigger>
          <TabsTrigger value="two" onMouseDown={(event) => event.preventDefault()}>
            Two
          </TabsTrigger>
        </TabsList>
      </Tabs>,
    );
    await user.click(tab("Two"));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it.each([["names a part of its own", "mine"], ["names none", undefined]])("keeps its stop when your aria-controls %s", (_, own) => {
    render(
      <Tabs defaultValue="two">
        <TabsList aria-label="Parts">
          <TabsTrigger value="one" aria-controls={own}>
            One
          </TabsTrigger>
          <TabsTrigger value="two" aria-controls={own}>
            Two
          </TabsTrigger>
        </TabsList>
      </Tabs>,
    );
    expect([tab("One").tabIndex, tab("Two").tabIndex]).toEqual([-1, 0]);
  });

  // The app refuses the change here too, so that a second ask of one press would be seen.
  it("asks the app once for a press where the pointer leaves the tab and comes back", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(three({ value: "one", onValueChange }));
    await user.pointer([{ keys: "[MouseLeft>]", target: tab("Three") }, { target: document.body }, { target: tab("Three") }, { keys: "[/MouseLeft]" }]);
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("three");
  });

  it("selects by a click with no press, after a press that was let go somewhere else", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(three({ value: "one", onValueChange }));
    await user.pointer([{ keys: "[MouseLeft>]", target: tab("Three") }, { target: document.body }, { keys: "[/MouseLeft]" }]);
    await new Promise((done) => setTimeout(done));
    onValueChange.mockClear();
    // As a screen reader presses it.
    fireEvent.click(tab("Three"));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("three");
  });

  // The row reads its stop from a name of ours.
  it("keeps its stop when you set data-value for something of your own", () => {
    render(
      <Tabs defaultValue="two">
        <TabsList aria-label="Parts">
          <TabsTrigger value="one" data-value="two">
            One
          </TabsTrigger>
          <TabsTrigger value="two" data-value="mine">
            Two
          </TabsTrigger>
        </TabsList>
      </Tabs>,
    );
    expect([tab("One").tabIndex, tab("Two").tabIndex]).toEqual([-1, 0]);
  });

  // The value stays, as when an app asks about unsaved changes first: one press asks it once.
  it.each(["[MouseLeft]", "{Enter}", " "])("asks the app once for one press: %s", async (press) => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(three({ value: "one", onValueChange, activationMode: "manual" }));
    if (press === "[MouseLeft]") await user.click(tab("Three"));
    else {
      tab("Three").focus();
      await user.keyboard(press);
    }
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("three");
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
