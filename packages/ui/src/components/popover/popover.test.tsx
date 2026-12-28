import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import ts from "typescript";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Button } from "../button/button";
import { Density } from "../density/density";
import { Dialog, DialogContent, DialogTitle } from "../dialog/dialog";
import { Popover, PopoverAnchor, PopoverClose, PopoverContent, type PopoverContentProps, type PopoverProps, PopoverTrigger } from "./popover";

/** jsdom has no popover feature, so by itself it is the browser that lacks it. This gives it one that does what the
 *  standard says: `beforetoggle` at once and `toggle` a moment later, Escape and a press outside close the one on top,
 *  and opening one closes the others that do not hold it. Safari gives a pressed button no focus, so the dialog around it
 *  has it, and gets it back when the panel closes. Real browsers are asked in research/overlays. */
function givePopover({ safari = false } = {}) {
  const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
  const matches = Element.prototype.matches;
  const open: HTMLElement[] = [];
  const tell = (el: HTMLElement, type: string, newState: string) => el.dispatchEvent(Object.assign(new Event(type), { newState }));
  const hide = (el: HTMLElement) => {
    if (!open.includes(el)) return;
    tell(el, "beforetoggle", "closed");
    open.splice(open.indexOf(el), 1);
    if (safari && el.contains(document.activeElement)) el.parentElement?.closest<HTMLElement>('[role="dialog"]')?.focus();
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
    if (top && pressed instanceof Node && !top.contains(pressed) && !top.contains(event.target as Node)) hide(top);
  };
  const key = (event: KeyboardEvent) => void (event.key === "Escape" && open.length && hide(open.at(-1)!));
  // The browser acts after the page has heard the event, whether or not the page stopped it from going further.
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

it("says so when a part stands outside Popover", () => {
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => render(<PopoverTrigger>Open</PopoverTrigger>)).toThrow("<PopoverTrigger> must be inside <Popover>.");
  errors.mockRestore();
});

/* While 8GN1 supports iOS before 18.4, no overlay may tell the browser which button a panel belongs to. In such a panel
   the page freezes for good as soon as a field gets the focus (WebKit bug 285811). See docs/decisions/0007. */
describe("no panel knows its button through the browser", () => {
  const withoutComments = (source: string) =>
    ts.transpileModule(source, { compilerOptions: { removeComments: true, jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext } }).outputText;
  const breaks = (source: string) => /popovertarget|(?:show|toggle)Popover\s*(?:\?\.)?\(\s*[^)\s]|commandfor/i.test(withoutComments(source));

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
