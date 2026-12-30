import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import ts from "typescript";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Button } from "../button/button";
import { ConfirmDialog } from "../confirm-dialog/confirm-dialog";
import { Density } from "../density/density";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "../dialog/dialog";
import { Hint, TooltipProvider } from "../tooltip/tooltip";
import { Popover, PopoverAnchor, PopoverClose, PopoverContent, type PopoverContentProps, type PopoverProps, PopoverTrigger } from "./popover";

/** jsdom has no popover feature, so by itself it is the browser that lacks it. This gives it one that does what the
 *  standard says: `beforetoggle` at once and `toggle` a moment later, Escape and a press outside close the one on top,
 *  and opening one closes the others that do not hold it. Safari gives a pressed button no focus, but what can take it
 *  around the button (a dialog, a row, a section), and gives it back there when the panel closes. Real browsers are asked
 *  in research/overlays and screenshots/popover-focus.spec.ts. */
function givePopover({ safari = false, deaf = false } = {}) {
  const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
  const matches = Element.prototype.matches;
  const open: HTMLElement[] = [];
  const tell = (el: HTMLElement, type: string, newState: string) => el.dispatchEvent(Object.assign(new Event(type), { newState }));
  const hide = (el: HTMLElement) => {
    if (!open.includes(el)) return;
    tell(el, "beforetoggle", "closed");
    open.splice(open.indexOf(el), 1);
    if (safari && el.contains(document.activeElement)) el.parentElement?.closest<HTMLElement>("[tabindex]")?.focus();
    setTimeout(() => act(() => void tell(el, "toggle", open.includes(el) ? "open" : "closed")));
  };
  proto.showPopover = function (this: HTMLElement) {
    if (open.includes(this)) throw new Error("It is open already.");
    if (!this.hasAttribute("popover")) throw new Error("It is no popover.");
    for (const other of [...open]) if (!other.contains(this)) hide(other);
    tell(this, "beforetoggle", "open");
    open.push(this);
    setTimeout(() => act(() => void tell(this, "toggle", open.includes(this) ? "open" : "closed")));
  };
  proto.hidePopover = function (this: HTMLElement) {
    hide(this);
  };
  proto.getAnimations = () => [];
  Element.prototype.matches = function (selector: string) {
    return selector === ":popover-open" ? open.includes(this as HTMLElement) : matches.call(this, selector);
  };
  // jsdom's own style sheet hides every popover, open or not.
  const seen = document.head.appendChild(document.createElement("style"));
  seen.textContent = "[popover] { display: block }";
  let pressed: EventTarget | null = null;
  const down = (event: Event) => void (pressed = event.target);
  const up = (event: Event) => {
    const top = open.at(-1);
    if (!deaf && top && pressed instanceof Node && !top.contains(pressed) && !top.contains(event.target as Node)) hide(top);
  };
  const key = (event: KeyboardEvent) => void (event.key === "Escape" && open.length && hide(open.at(-1)!));
  const press = (event: Event) => {
    const pressedButton = safari && !event.defaultPrevented && (event.target as Element).closest("button");
    if (!pressedButton) return;
    event.preventDefault();
    const around = pressedButton.parentElement!.closest<HTMLElement>("[tabindex]");
    if (around) around.focus();
    else (document.activeElement as HTMLElement | null)?.blur();
  };
  // The browser acts after the page has heard the event, whether or not the page stopped it from going further.
  window.addEventListener("mousedown", press);
  document.addEventListener("pointerdown", down, true);
  document.addEventListener("pointerup", up, true);
  const dispatch = EventTarget.prototype.dispatchEvent;
  EventTarget.prototype.dispatchEvent = function (event: Event) {
    const result = dispatch.call(this, event);
    if (event.type === "keydown" && !event.defaultPrevented) key(event as KeyboardEvent);
    return result;
  };
  return () => {
    for (const name of ["showPopover", "hidePopover", "getAnimations"]) delete proto[name];
    Element.prototype.matches = matches;
    EventTarget.prototype.dispatchEvent = dispatch;
    seen.remove();
    window.removeEventListener("mousedown", press);
    document.removeEventListener("pointerdown", down, true);
    document.removeEventListener("pointerup", up, true);
  };
}

const panel = () => screen.queryByRole("dialog", { name: "Filters", hidden: true });
const button = (name: string) => screen.getByRole("button", { name, hidden: true });
const closed = () => waitFor(() => expect(panel()).toBeNull());
const Filters = ({ content, children, ...root }: PopoverProps & { content?: Partial<PopoverContentProps> }) => (
  <>
    <button type="button">Elsewhere</button>
    <p>Empty place</p>
    <Popover {...root}>
      <PopoverTrigger asChild>
        <Button>Open</Button>
      </PopoverTrigger>
      <PopoverContent aria-label="Filters" {...content}>
        {children ?? (
          <>
            <a href="#help">Help</a>
            <input aria-label="Words" defaultValue="late" />
            <PopoverClose>Apply</PopoverClose>
          </>
        )}
      </PopoverContent>
    </Popover>
  </>
);

describe.each([
  ["with the browser's own popover", true],
  ["in a browser without it", false],
] as const)("Popover %s", (_name, has) => {
  let takeAway = () => {};
  beforeEach(() => {
    if (has) takeAway = givePopover();
    else expect("showPopover" in HTMLElement.prototype).toBe(false);
  });
  afterEach(() => {
    takeAway();
    takeAway = () => {};
  });

  it("keeps a dialog that is written in it: the dialog lies in its panel, and Escape closes the dialog alone", async () => {
    const user = userEvent.setup();
    render(
      <Popover>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent aria-label="Filters">
          <Dialog>
            <DialogTrigger>Rename</DialogTrigger>
            <DialogContent aria-describedby={undefined}>
              <DialogTitle>Rename it</DialogTitle>
              <input aria-label="Name" />
            </DialogContent>
          </Dialog>
        </PopoverContent>
      </Popover>,
    );
    await user.click(button("Open"));
    await user.click(button("Rename"));
    const dialog = () => screen.queryByRole("dialog", { name: "Rename it", hidden: true });
    expect(panel()!.contains(dialog())).toBe(true);
    await user.click(screen.getByRole("textbox", { name: "Name", hidden: true }));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(dialog()).toBeNull());
    expect(panel()).not.toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(button("Rename")));
  });

  it("a dialog that is written in it does not send the form around both, by Enter or by a button", async () => {
    const user = userEvent.setup();
    const sent = vi.fn((event: React.FormEvent) => event.preventDefault());
    const own = vi.fn((event: React.FormEvent) => (event.preventDefault(), event.stopPropagation()));
    function Asks() {
      const [asked, setAsked] = React.useState(false);
      return (
        <>
          <button type="button" onClick={() => setAsked(true)}>
            Delete
          </button>
          <ConfirmDialog open={asked} onOpenChange={setAsked} title="Delete it?" description="It goes." confirmLabel="Yes" onConfirm={() => {}} />
        </>
      );
    }
    render(
      <form aria-label="Outer" onSubmit={sent}>
        <Popover>
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent aria-label="Filters">
            <Asks />
            <Dialog>
              <DialogTrigger>Rename</DialogTrigger>
              <DialogContent aria-describedby={undefined}>
                <DialogTitle>Rename it</DialogTitle>
                <input aria-label="Name" name="name" />
                <Button>Save</Button>
                <form aria-label="Own" onSubmit={own}>
                  <input aria-label="Colour" />
                </form>
              </DialogContent>
            </Dialog>
          </PopoverContent>
        </Popover>
        <button type="submit">Send</button>
      </form>,
    );
    const hidden = (role: string, name: string) => screen.getByRole(role, { name, hidden: true });
    await user.click(button("Open"));
    await user.click(button("Delete"));
    await user.click(hidden("button", "Yes"));
    await user.click(hidden("button", "Cancel"));
    await waitFor(() => expect(screen.queryByRole("heading", { name: "Delete it?", hidden: true })).toBeNull());
    await user.click(button("Rename"));
    await user.type(hidden("textbox", "Name"), "Harbour{Enter}");
    await user.click(hidden("button", "Save"));
    expect(new FormData(hidden("form", "Outer") as HTMLFormElement).has("name")).toBe(false);
    expect(sent).not.toHaveBeenCalled();
    // A form of its own is sent as anywhere.
    await user.type(hidden("textbox", "Colour"), "red{Enter}");
    expect(own).toHaveBeenCalledTimes(1);
    expect(sent).not.toHaveBeenCalled();
  });

  it.each(["click", "Enter", " "])("opens by %s, and the focus goes to the first control, its text selected", async (how) => {
    const user = userEvent.setup();
    render(<Filters />);
    expect(panel()).toBeNull();
    if (how === "click") await user.click(button("Open"));
    else {
      button("Open").focus();
      await user.keyboard(`{${how}}`);
    }
    expect(panel()).toBeInTheDocument();
    const words = screen.getByLabelText<HTMLInputElement>("Words");
    expect(words).toHaveFocus(); // not the link before it
    expect([words.selectionStart, words.selectionEnd]).toEqual([0, 4]);
  });

  it("gives the focus to the panel when nothing in it takes it", async () => {
    render(<Filters>Only words</Filters>);
    await userEvent.click(button("Open"));
    expect(panel()).toHaveFocus();
  });

  it("leaves the focus to a caller who asks for it", async () => {
    render(<Filters content={{ onOpenAutoFocus: (event) => (event.preventDefault(), button("Apply").focus()) }} />);
    await userEvent.click(button("Open"));
    expect(button("Apply")).toHaveFocus();
  });

  it("closes on Escape, and the focus goes back to its button", async () => {
    const told = vi.fn();
    render(<Filters onOpenChange={told} />);
    await userEvent.click(button("Open"));
    await userEvent.keyboard("{Escape}");
    await closed();
    expect(button("Open")).toHaveFocus();
    expect(told.mock.calls).toEqual([[true], [false]]);
  });

  it("closes by a button in it, and the focus goes back", async () => {
    const told = vi.fn();
    render(<Filters onOpenChange={told} />);
    await userEvent.click(button("Open"));
    await userEvent.click(button("Apply"));
    await closed();
    expect(button("Open")).toHaveFocus();
    expect(told.mock.calls).toEqual([[true], [false]]);
  });

  it("closes by a second press on its button, and opens again by a third", async () => {
    const told = vi.fn();
    render(<Filters onOpenChange={told} />);
    await userEvent.click(button("Open"));
    await userEvent.click(button("Open"));
    await closed();
    expect(button("Open")).toHaveFocus();
    await userEvent.click(button("Open"));
    expect(panel()).toBeInTheDocument();
    expect(told.mock.calls).toEqual([[true], [false], [true]]);
  });

  it("opens from the keyboard after a press that was not finished", async () => {
    render(<Filters />);
    await userEvent.click(button("Open"));
    fireEvent.pointerDown(button("Open"));
    fireEvent.pointerCancel(button("Open"));
    await userEvent.keyboard("{Escape}");
    await closed();
    await userEvent.keyboard("{Enter}");
    expect(panel()).toBeInTheDocument();
  });

  it("closes by a press outside, once, and does not pull the focus back", async () => {
    const told = vi.fn();
    render(<Filters onOpenChange={told} />);
    await userEvent.click(button("Open"));
    await userEvent.click(screen.getByText("Empty place"));
    await closed();
    expect(button("Open")).not.toHaveFocus();
    expect(told.mock.calls).toEqual([[true], [false]]);
  });

  it("lets the press outside do its work", async () => {
    const pressed = vi.fn();
    render(<Filters />);
    button("Elsewhere").addEventListener("click", pressed);
    await userEvent.click(button("Open"));
    await userEvent.click(button("Elsewhere"));
    await closed();
    expect(pressed).toHaveBeenCalledOnce();
    expect(button("Elsewhere")).toHaveFocus();
  });

  it("stays open while a finger scrolls the page, and while one presses in the panel", async () => {
    render(<Filters />);
    await userEvent.click(button("Open"));
    fireEvent.pointerDown(screen.getByText("Empty place"));
    fireEvent.pointerCancel(screen.getByText("Empty place"));
    await userEvent.click(screen.getByLabelText("Words"));
    await new Promise((done) => setTimeout(done, 20));
    expect(panel()).toHaveAttribute("data-state", "open");
  });

  it("closes when the focus leaves it", async () => {
    render(<Filters />);
    await userEvent.click(button("Open"));
    act(() => button("Elsewhere").focus());
    await closed();
    expect(button("Elsewhere")).toHaveFocus();
  });

  it("stays open when the focus goes to its own button", async () => {
    render(<Filters />);
    await userEvent.click(button("Open"));
    act(() => button("Open").focus());
    await new Promise((done) => setTimeout(done, 20));
    expect(panel()).toHaveAttribute("data-state", "open");
  });

  it("obeys an owner who opens and closes it", async () => {
    const { rerender } = render(<Filters open={false} />);
    expect(panel()).toBeNull();
    rerender(<Filters open />);
    expect(panel()).toBeInTheDocument();
    rerender(<Filters open={false} />);
    await closed();
  });

  it.each(["Escape", "outside", "button", "close"])("stays open when its owner says so (%s), and asks once", async (how) => {
    const told = vi.fn();
    render(<Filters open onOpenChange={told} />);
    if (how === "Escape") await userEvent.keyboard("{Escape}");
    if (how === "outside") fireEvent.pointerDown(screen.getByText("Empty place"));
    if (how === "outside" && !has) fireEvent.pointerUp(screen.getByText("Empty place"));
    if (how === "button") fireEvent.click(button("Open"));
    if (how === "close") fireEvent.click(button("Apply"));
    await new Promise((done) => setTimeout(done, 20));
    expect(panel()).toHaveAttribute("data-state", "open");
    if (has) expect(panel()!.matches(":popover-open")).toBe(true);
    if (how !== "outside" || !has) expect(told.mock.calls).toEqual([[false]]);
  });

  it("one press of Escape closes the panel and not the Dialog around it", async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Around</DialogTitle>
          <Filters />
        </DialogContent>
      </Dialog>,
    );
    await userEvent.click(button("Open"));
    await userEvent.keyboard("{Escape}");
    await closed();
    expect(screen.getByRole("dialog", { name: "Around" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Around" })).toBeNull());
  });

  it("holds another one, and Escape closes them one by one", async () => {
    render(
      <Filters>
        <Popover>
          <PopoverTrigger>More</PopoverTrigger>
          <PopoverContent aria-label="Inner">
            <button type="button">Deep</button>
          </PopoverContent>
        </Popover>
      </Filters>,
    );
    const inner = () => screen.queryByRole("dialog", { name: "Inner", hidden: true });
    await userEvent.click(button("Open"));
    await userEvent.click(button("More"));
    expect(button("Deep")).toHaveFocus();
    expect(panel()).toHaveAttribute("data-state", "open");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(inner()).toBeNull());
    expect(button("More")).toHaveFocus();
    expect(panel()).toHaveAttribute("data-state", "open");
    await userEvent.keyboard("{Escape}");
    await closed();
  });

  it("closes one when another opens", async () => {
    render(
      <>
        <Filters />
        <Popover>
          <PopoverTrigger>Other</PopoverTrigger>
          <PopoverContent aria-label="Second">
            <button type="button">Here</button>
          </PopoverContent>
        </Popover>
      </>,
    );
    await userEvent.click(button("Open"));
    await userEvent.click(button("Other"));
    await closed();
    expect(screen.getByRole("dialog", { name: "Second", hidden: true })).toHaveAttribute("data-state", "open");
  });

  it("says what it is to a screen reader", async () => {
    render(<Filters />);
    expect(button("Open")).toHaveAttribute("aria-haspopup", "dialog");
    expect(button("Open")).toHaveAttribute("aria-expanded", "false");
    expect(button("Open")).not.toHaveAttribute("aria-controls");
    await userEvent.click(button("Open"));
    expect(button("Open")).toHaveAttribute("aria-expanded", "true");
    expect(button("Open")).toHaveAttribute("aria-controls", panel()!.id);
  });

  it("does not send the form around it", async () => {
    const sent = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form onSubmit={sent}>
        <Popover>
          <PopoverTrigger>Plain</PopoverTrigger>
          <PopoverContent aria-label="Filters">
            <PopoverClose>Done</PopoverClose>
          </PopoverContent>
        </Popover>
      </form>,
    );
    await userEvent.click(button("Plain"));
    await userEvent.click(button("Done"));
    await closed();
    expect(sent).not.toHaveBeenCalled();
  });

  it("calls the caller's handlers first, and obeys one that prevents the press", async () => {
    render(
      <Popover>
        <PopoverTrigger asChild>
          <Button onClick={(event) => event.preventDefault()}>Never</Button>
        </PopoverTrigger>
        <PopoverContent aria-label="Filters">Body</PopoverContent>
      </Popover>,
    );
    await userEvent.click(button("Never"));
    expect(panel()).toBeNull();
  });

  it("lies in the region of its button, and so takes its density", async () => {
    render(
      <Density value="comfortable" data-testid="region">
        <Filters />
      </Density>,
    );
    await userEvent.click(button("Open"));
    expect(panel()!.closest("[data-density]")).toHaveAttribute("data-density", "comfortable");
  });

  it("gives the caller its elements", async () => {
    const trigger = React.createRef<HTMLButtonElement>();
    const content = React.createRef<HTMLDivElement>();
    render(
      <Popover defaultOpen>
        <PopoverTrigger ref={trigger}>Open</PopoverTrigger>
        <PopoverContent ref={content} aria-label="Filters" className="w-56 p-3">
          Body
        </PopoverContent>
      </Popover>,
    );
    expect(trigger.current).toBe(button("Open"));
    expect(content.current).toBe(panel());
    expect(content.current).toHaveClass("w-56", "p-3");
    expect(content.current).not.toHaveClass("p-1");
  });

  it("stands beside its button, or beside the anchor when there is one", async () => {
    const at = (el: HTMLElement, left: number, top: number, width = 80, height = 30) => (el.getBoundingClientRect = () => new DOMRect(left, top, width, height));
    render(
      <Popover>
        <PopoverAnchor data-testid="anchor">Field</PopoverAnchor>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent aria-label="Filters" align="start" sideOffset={6}>
          Body
        </PopoverContent>
      </Popover>,
    );
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1000); // jsdom's window has no width
    at(button("Open"), 500, 300);
    at(screen.getByTestId("anchor"), 40, 100);
    HTMLDivElement.prototype.getBoundingClientRect = function () {
      return new DOMRect(Number.parseFloat(this.style.left), Number.parseFloat(this.style.top));
    };
    await userEvent.click(button("Open"));
    delete (HTMLDivElement.prototype as Partial<HTMLDivElement>).getBoundingClientRect;
    expect(panel()).toHaveStyle({ left: "40px", top: "136px" });
    expect(panel()).toHaveAttribute("data-side", "bottom");
    vi.restoreAllMocks();
  });

  it("wears the look of a floating surface, and its name", async () => {
    render(<Filters />);
    await userEvent.click(button("Open"));
    expect(panel()).toHaveClass("corner-md", "border", "border-border", "shadow-overlay", "text-body", "role-default");
    expect(panel()!.className).not.toMatch(/\[\d|rounded-\[|border-border-strong/);
    expect(panel()).toHaveAttribute("data-8gn1-popover-content", "");
    expect(button("Open")).toHaveAttribute("data-8gn1-popover-trigger", "");
    expect(button("Apply")).toHaveAttribute("data-8gn1-popover-close", "");
  });

  it("logs nothing while it opens and closes", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <React.StrictMode>
        <Filters />
      </React.StrictMode>,
    );
    await userEvent.click(button("Open"));
    await userEvent.keyboard("{Escape}");
    await closed();
    await userEvent.click(button("Open"));
    await userEvent.click(button("Elsewhere"));
    await closed();
    expect(errors.mock.calls).toEqual([]);
    errors.mockRestore();
  });
});

describe.each([
  ["with the browser's own popover", {}],
  ["in Safari", { safari: true }],
  ["in Safari that does not hear a press outside", { safari: true, deaf: true }],
  ["in a browser without it", null],
] as const)("Popover beside the focus, %s", (_name, has) => {
  let takeAway = () => {};
  beforeEach(() => {
    if (has) takeAway = givePopover(has);
  });
  afterEach(() => {
    takeAway();
    takeAway = () => {};
  });
  const later = () => act(() => new Promise<void>((done) => setTimeout(done, 20)));
  const Page = ({ dialog, ...props }: { dialog?: boolean } & React.ComponentProps<typeof Filters>) => {
    const page = (
      <>
        <input aria-label="Berth" />
        <Filters {...props} />
        <p>Open water</p>
      </>
    );
    return dialog ? (
      <Dialog defaultOpen>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Around</DialogTitle>
          {page}
        </DialogContent>
      </Dialog>
    ) : (
      page
    );
  };

  it.each([
    ["on nothing, on the page", false, () => screen.getByText("Open water")],
    ["on nothing, in a dialog", true, () => screen.getByText("Open water")],
    ["on a field", false, () => screen.getByLabelText("Berth")],
  ] as const)("tells an owner that keeps it open once of a press %s", async (_where, dialog, at) => {
    const told = vi.fn();
    render(<Page dialog={dialog} open onOpenChange={told} />);
    await userEvent.click(at());
    await later();
    expect(told.mock.calls).toEqual([[false]]);
    // The next press is a new one, and so is the key.
    await userEvent.click(at());
    await later();
    expect(told).toHaveBeenCalledTimes(2);
    await userEvent.keyboard("{Escape}");
    await later();
    expect(told).toHaveBeenCalledTimes(3);
  });

  it.each([false, true])("gives the button the focus after Escape, when the field that had it has gone (in a dialog: %s)", async (dialog) => {
    let drop = () => {};
    function Gone() {
      const [field, setField] = React.useState(true);
      drop = () => setField(false);
      const inside = (
        <Popover>
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent aria-label="Filters">{field && <input aria-label="Words" />}</PopoverContent>
        </Popover>
      );
      if (!dialog) return inside;
      return (
        <Dialog defaultOpen>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>Around</DialogTitle>
            {inside}
          </DialogContent>
        </Dialog>
      );
    }
    render(<Gone />);
    await userEvent.click(button("Open"));
    act(() => drop());
    expect(document.body).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await closed();
    expect(button("Open")).toHaveFocus();
  });

  it.each(["disabled", "gone"])("gives the focus to what is around it when the button is %s", async (how) => {
    let change = () => {};
    function Changes() {
      const [changed, setChanged] = React.useState(false);
      change = () => setChanged(true);
      return (
        <div role="group" aria-label="Row" tabIndex={-1}>
          <Popover>
            {!(changed && how === "gone") && <PopoverTrigger disabled={changed}>Open</PopoverTrigger>}
            <PopoverContent aria-label="Filters">
              <input aria-label="Words" />
            </PopoverContent>
          </Popover>
        </div>
      );
    }
    render(<Changes />);
    await userEvent.click(button("Open"));
    act(() => change());
    await userEvent.keyboard("{Escape}");
    await closed();
    expect(screen.getByRole("group", { name: "Row" })).toHaveFocus();
  });

  it("leaves the focus in the panel when the button gets it just after, as from a label in Safari", async () => {
    render(
      <>
        <Filters />
        <label>Words of the label</label>
      </>,
    );
    const label = screen.getByText("Words of the label") as HTMLLabelElement;
    label.htmlFor = button("Open").id = "open";
    fireEvent.click(screen.getByRole("button", { name: /label/ }));
    const it = document.getElementById("open")!;
    act(() => it.focus());
    await later();
    expect(screen.getByLabelText("Words")).toHaveFocus();
    expect(screen.getByRole("dialog", { name: "Filters" })).toHaveAttribute("data-state", "open");
  });

  it("leaves the focus on a button without a label, when its owner puts it there just after", async () => {
    render(<Filters />);
    fireEvent.click(button("Open"));
    act(() => button("Open").focus());
    await later();
    expect(button("Open")).toHaveFocus();
    expect(panel()).toHaveAttribute("data-state", "open");
  });

  it("opens no tooltip for the focus in its panel, when the tooltip is around all of it", async () => {
    render(
      <TooltipProvider>
        <Hint label="Tip">
          <div>
            <Filters />
          </div>
        </Hint>
      </TooltipProvider>,
    );
    // jsdom knows no `:focus-visible`: everything that has the focus counts.
    const matches = Element.prototype.matches;
    Element.prototype.matches = function (selector: string) {
      return selector === ":focus-visible" ? this === document.activeElement : matches.call(this, selector);
    };
    fireEvent.click(button("Open"));
    await later();
    expect(screen.getByLabelText("Words")).toHaveFocus();
    expect(screen.queryByRole("tooltip")).toBeNull();
    await userEvent.keyboard("{Escape}");
    await closed();
    Element.prototype.matches = matches;
  });
});

it("opens no tooltip for the focus in a dialog, when the tooltip is around all of it", async () => {
  render(
    <TooltipProvider>
      <Hint label="Tip">
        <div>
          <Dialog>
            <DialogTrigger>Ask</DialogTrigger>
            <DialogContent aria-describedby={undefined}>
              <DialogTitle>Around</DialogTitle>
              <input aria-label="Berth" />
            </DialogContent>
          </Dialog>
        </div>
      </Hint>
    </TooltipProvider>,
  );
  const matches = Element.prototype.matches;
  Element.prototype.matches = function (selector: string) {
    return selector === ":focus-visible" ? this === document.activeElement : matches.call(this, selector);
  };
  fireEvent.click(button("Ask"));
  act(() => screen.getByLabelText("Berth").focus());
  await act(() => new Promise<void>((done) => setTimeout(done, 20)));
  expect(screen.queryByRole("tooltip", { hidden: true })).toBeNull();
  Element.prototype.matches = matches;
});

it("stays in the page until its closing movement has ended", async () => {
  const takeAway = givePopover();
  let end = () => {};
  (HTMLElement.prototype as unknown as { getAnimations: () => unknown }).getAnimations = () => [{ finished: new Promise<void>((done) => (end = done)) }];
  render(<Filters />);
  await userEvent.click(button("Open"));
  await userEvent.click(button("Apply"));
  expect(panel()).toHaveAttribute("data-state", "closed");
  await act(async () => end());
  await closed();
  takeAway();
});

describe.each([
  ["with the browser's own popover", {}],
  ["in Safari", { safari: true }],
  ["in a browser without it", null],
] as const)("Popover in a Dialog, %s", (_name, has) => {
  let takeAway = () => {};
  beforeEach(() => {
    if (has) takeAway = givePopover(has);
  });
  afterEach(() => {
    takeAway();
    takeAway = () => {};
  });
  const inDialog = async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Around</DialogTitle>
          <input aria-label="Berth" />
          <Filters />
        </DialogContent>
      </Dialog>,
    );
    await userEvent.click(button("Open"));
    expect(screen.getByLabelText("Words")).toHaveFocus();
  };

  it.each(["Escape", "its button"])("gives the focus back to its own button after %s, and not to the Dialog", async (how) => {
    await inDialog();
    if (how === "Escape") await userEvent.keyboard("{Escape}");
    else await userEvent.click(button("Apply"));
    await closed();
    expect(button("Open")).toHaveFocus();
  });

  it("gives the focus back after a press on nothing", async () => {
    await inDialog();
    await userEvent.click(screen.getByText("Empty place"));
    await closed();
    expect(button("Open")).toHaveFocus();
  });

  it("closes when a press on nothing ends, and not when it begins", async () => {
    await inDialog();
    const empty = screen.getByText("Empty place");
    fireEvent.pointerDown(empty);
    act(() => screen.getByRole("dialog", { name: "Around" }).focus());
    expect(panel()).toHaveAttribute("data-state", "open");
    fireEvent.pointerUp(empty);
    await closed();
    expect(button("Open")).toHaveFocus();
  });

  it("leaves words selected that a press beside it has selected", async () => {
    await inDialog();
    const empty = screen.getByText("Empty place");
    fireEvent.pointerDown(empty);
    act(() => screen.getByRole("dialog", { name: "Around" }).focus());
    getSelection()!.selectAllChildren(empty);
    fireEvent.pointerUp(empty);
    await closed();
    expect(button("Open")).not.toHaveFocus();
    getSelection()!.removeAllRanges();
  });

  it("leaves the focus where the person put it", async () => {
    await inDialog();
    await userEvent.click(screen.getByLabelText("Berth"));
    await closed();
    expect(screen.getByLabelText("Berth")).toHaveFocus();
  });

  it.runIf(has)("forgets the press beside it when it opens again while it still moves away", async () => {
    (HTMLElement.prototype as unknown as { getAnimations: () => unknown[] }).getAnimations = () => [{ finished: new Promise(() => {}) }];
    await inDialog();
    await userEvent.click(screen.getByLabelText("Berth"));
    await waitFor(() => expect(panel()).toHaveAttribute("data-state", "closed"));
    await userEvent.click(button("Open"));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(panel()).toHaveAttribute("data-state", "closed"));
    expect(button("Open")).toHaveFocus();
  });

  it.runIf(has)("leaves the focus alone after a press that starts on a field and ends beside it", async () => {
    await inDialog();
    fireEvent.pointerDown(screen.getByLabelText("Berth"));
    fireEvent.pointerUp(screen.getByText("Empty place"));
    await closed();
    expect(button("Open")).not.toHaveFocus();
  });

  it("leaves the focus alone after a press on a button that takes none", async () => {
    await inDialog();
    const around = screen.getByRole("dialog", { name: "Around" });
    button("Elsewhere").addEventListener("mousedown", (event) => (event.preventDefault(), around.focus()));
    await userEvent.click(button("Elsewhere"));
    await closed();
    expect(button("Open")).not.toHaveFocus();
  });
});

describe.each([
  ["with the browser's own popover", {}],
  ["in Safari", { safari: true }],
  // iOS before 18.3: the browser does not close the panel on a press outside, the component does.
  ["in Safari that does not hear a press outside", { safari: true, deaf: true }],
  ["in a browser without it", null],
] as const)("Popover in a place that can take the focus itself, %s", (_name, has) => {
  let takeAway = () => {};
  beforeEach(() => {
    if (has) takeAway = givePopover(has);
  });
  afterEach(() => {
    takeAway();
    takeAway = () => {};
  });

  const place = () => screen.getByRole("group", { name: "Place" });
  /** A table row or a card (`tabIndex` 0), or a section (-1), around the button. Its owner may put the focus somewhere. */
  const Place = ({ tabIndex = 0, to, told, late }: { tabIndex?: number; to?: () => HTMLElement; told?: (open: boolean) => void; late?: boolean }) => {
    const [open, setOpen] = React.useState(false);
    return (
      <div role="group" aria-label="Place" tabIndex={tabIndex}>
        <span>Place words</span>
        <Popover
          open={open}
          onOpenChange={(next) => {
            told?.(next);
            if (!next) to?.().focus();
            if (next || !late) setOpen(next);
          }}
        >
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent aria-label="Filters">
            <input aria-label="Words" />
            <PopoverClose>Apply</PopoverClose>
          </PopoverContent>
        </Popover>
        <button type="button" onClick={() => setOpen(false)}>
          Shut by code
        </button>
      </div>
    );
  };
  const inDialog = (it: React.ReactNode) =>
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Around</DialogTitle>
          <p>Empty place</p>
          <input aria-label="Berth" />
          {it}
        </DialogContent>
      </Dialog>,
    );
  const around = () => screen.getByRole("dialog", { name: "Around" });
  const open = async () => {
    await userEvent.click(button("Open"));
    expect(screen.getByLabelText("Words")).toHaveFocus();
  };
  const ways = {
    Escape: () => userEvent.keyboard("{Escape}"),
    "its Apply button": () => userEvent.click(button("Apply")),
    "a press on nothing": () => userEvent.click(screen.getByText("Empty place")),
  };

  it("closes when the focus goes to the place around its button", async () => {
    render(<Place />);
    await open();
    act(() => place().focus());
    await closed();
    expect(place()).toHaveFocus();
  });

  it.each(["Escape", "its Apply button"] as const)("gives the focus to its button after %s, and not to the place around it", async (how) => {
    const told = vi.fn();
    render(<Place told={told} />);
    await open();
    await ways[how]();
    await closed();
    expect(button("Open")).toHaveFocus();
    expect(told.mock.calls).toEqual([[true], [false]]);
  });

  describe.each([0, -1])("with tabIndex %i", (tabIndex) => {
    it.each(["Escape", "its Apply button", "a press on nothing"] as const)("leaves the focus where its owner put it, after %s", async (how) => {
      const told = vi.fn();
      inDialog(<Place tabIndex={tabIndex} to={place} told={told} />);
      await open();
      await ways[how]();
      await closed();
      expect(place()).toHaveFocus();
      expect(told.mock.calls).toEqual([[true], [false]]);
    });

    it("leaves the focus on it after a press on it, in a dialog", async () => {
      inDialog(<Place tabIndex={tabIndex} />);
      await open();
      await userEvent.click(screen.getByText("Place words"));
      await closed();
      expect(place()).toHaveFocus();
    });
  });

  it("leaves the focus on a field that its owner chose, after Escape", async () => {
    inDialog(<Place to={() => screen.getByLabelText("Berth")} />);
    await open();
    await userEvent.keyboard("{Escape}");
    await closed();
    expect(screen.getByLabelText("Berth")).toHaveFocus();
  });

  it("closes when code gives the focus to the dialog around it", async () => {
    inDialog(<Filters />);
    await open();
    act(() => around().focus());
    await closed();
    expect(around()).toHaveFocus();
  });

  it("gives the focus back after a press on nothing before its owner has closed it", async () => {
    inDialog(<Place late />);
    await open();
    await userEvent.click(screen.getByText("Empty place"));
    expect(button("Open")).toHaveFocus();
  });

  it("gives the focus back when code closes it while the focus is in it", async () => {
    inDialog(<Place />);
    await open();
    fireEvent.click(button("Shut by code"));
    await closed();
    expect(button("Open")).toHaveFocus();
  });
});

it("still closes from outside after its owner has thrown", async () => {
  const takeAway = givePopover();
  const caught = (event: ErrorEvent) => event.preventDefault();
  window.addEventListener("error", caught);
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  let fails = true;
  const told = vi.fn((open: boolean) => {
    if (open || !fails) return;
    fails = false;
    throw new Error("The owner's own fault");
  });
  render(<Filters open onOpenChange={told} />);
  act(() => button("Elsewhere").focus());
  act(() => screen.getByLabelText("Words").focus());
  act(() => button("Elsewhere").focus());
  expect(told.mock.calls).toEqual([[false], [false]]);
  window.removeEventListener("error", caught);
  errors.mockRestore();
  takeAway();
});

it("says so when a part stands outside Popover", () => {
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => render(<PopoverTrigger>Open</PopoverTrigger>)).toThrow("<PopoverTrigger> must be inside <Popover>.");
  errors.mockRestore();
});

/* While 8GN1 supports iOS before 18.4, no overlay may tell the browser which button a panel belongs to. In such a panel
   the page freezes for good as soon as a field gets the focus (WebKit bug 285811). See docs/decisions/0007. */
// `submit` does not leave a shadow root, so the window never hears of it there. A real browser cannot show this yet: in a
// shadow root the popover closes before a dialog in it is up.
it("in a shadow root too, a dialog that is written in a popover sends nothing", async () => {
  const takeAway = givePopover();
  const host = document.body.appendChild(document.createElement("div"));
  const root = host.attachShadow({ mode: "open" });
  const container = root.appendChild(document.createElement("div"));
  const sent = vi.fn((event: React.FormEvent) => event.preventDefault());
  const view = render(
    <form onSubmit={sent}>
      <Popover defaultOpen>
        <PopoverContent aria-label="Filters">
          <Dialog defaultOpen>
            <DialogContent aria-describedby={undefined}>
              <DialogTitle>Rename it</DialogTitle>
              <Button>Save</Button>
            </DialogContent>
          </Dialog>
        </PopoverContent>
      </Popover>
    </form>,
    { container, baseElement: container },
  );
  const save = await waitFor(() => view.getByRole("button", { name: "Save", hidden: true }));
  const seen: Event[] = [];
  // Heard before the form itself, which is inside: what became of the event is read after.
  root.addEventListener("submit", (event) => seen.push(event), true);
  fireEvent.click(save);
  expect(seen).toHaveLength(1);
  expect(seen[0]!.defaultPrevented).toBe(true);
  expect(sent).not.toHaveBeenCalled();
  view.unmount();
  host.remove();
  takeAway();
});

describe("no panel knows its button through the browser", () => {
  const withoutComments = (source: string) =>
    ts.transpileModule(source, { compilerOptions: { removeComments: true, jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext } }).outputText;
  // Taking the comments out is slow: it is done only for a source that holds one of the words. With every file, the test
  // passed its five seconds on a busy machine (#558).
  const breaks = (source: string) =>
    /popovertarget|(?:show|toggle)Popover|commandfor/i.test(source) && /popovertarget|(?:show|toggle)Popover\s*(?:\?\.)?\(\s*[^)\s]|commandfor/i.test(withoutComments(source));

  it("nowhere in the package", () => {
    const src = join(__dirname, "../..");
    const files = (readdirSync(src, { recursive: true }) as string[]).filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file));
    expect(files.length).toBeGreaterThan(50);
    expect(files.filter((file) => breaks(readFileSync(join(src, file), "utf8")))).toEqual([]);
  });

  it.each([
    'const a = <button popoverTarget="x" />;',
    'const a = <button {...{ popovertarget: "x" }} />;',
    'el.setAttribute("popovertarget", "x");',
    "button.popoverTargetElement = el;",
    "el.showPopover({ source: button });",
    "el.showPopover(options);",
    "el.togglePopover({ source: button });",
    'const a = <button commandfor="x" command="show-popover" />;',
  ])("sees %s", (source) => expect(breaks(source)).toBe(true));

  it.each(["el.showPopover();", "el?.showPopover?.();", "// never popovertarget\nel.hidePopover();"])("lets %s be", (source) => expect(breaks(source)).toBe(false));
});
