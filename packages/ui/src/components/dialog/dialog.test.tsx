import * as React from "react";
import { act, configure, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { closeByBrowser, giveDialog } from "../../lib/testing/give-dialog";
import { givePopover } from "../../lib/testing/give-popover";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../tooltip/tooltip";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, type DialogContentProps, type DialogProps } from "./dialog";

const win = () => screen.queryByRole<HTMLDialogElement>("dialog", { hidden: true })!;
const button = (name: string) => screen.getByRole("button", { name, hidden: true });
const field = (name: string) => screen.getByLabelText<HTMLInputElement>(name);
const settled = () => act(() => new Promise((done) => setTimeout(done, 20)));
/** The window lies from 100 to 300, and all beside it is the shade. */
const lies = (el: HTMLElement) => (el.getBoundingClientRect = () => new DOMRect(100, 100, 200, 200));
const at = (el: Element, x: number, type: string) => act(() => void el.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: 150 }), { pointerType: "mouse" })));
const press = (el: Element, from: number, to = from) => {
  at(el, from, "pointerdown");
  at(el, to, "pointerup");
  at(el, to, "click");
};
const down = (more?: object) => fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape", ...more });
const up = () => fireEvent.keyUp(document.activeElement ?? document.body, { key: "Escape" });
const escape = (more?: object) => {
  const goesOn = down(more);
  up();
  return goesOn;
};
/** What the browser sends for the way back of a phone, and Safari up to 18 also after an Escape that closed a panel. */
const cancel = () => act(() => void win().dispatchEvent(new Event("cancel", { cancelable: true })));

/** A dialog whose owner keeps the state, or refuses to. */
function Owned({ onOpenChange, stays = false, content, children, ...props }: DialogProps & { stays?: boolean; content?: DialogContentProps }) {
  const [open, setOpen] = React.useState(true);
  return (
    <Dialog open={stays || open} onOpenChange={(next) => { onOpenChange?.(next); setOpen(next); }} {...props}>
      <DialogContent {...content}>
        <DialogTitle>Berth 14</DialogTitle>
        {children ?? <button>One</button>}
      </DialogContent>
    </Dialog>
  );
}

let take: (() => void)[] = [];
const give = () => (take = [givePopover(), giveDialog()]);
beforeEach(give);
afterEach(() => {
  take.splice(0).forEach((back) => back());
  configure({ reactStrictMode: false });
  Reflect.deleteProperty(HTMLElement.prototype, "getAnimations");
});

describe("Dialog, what it is", () => {
  it("opens on its trigger, and has its name and its description from what is in it", async () => {
    const told = vi.fn();
    render(
      <Dialog onOpenChange={told}>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Move the boat?</DialogTitle>
            <DialogDescription>It goes to berth 7.</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    expect(win()).toBeNull();
    expect(button("Open")).toHaveAttribute("aria-haspopup", "dialog");
    expect(button("Open")).toHaveAttribute("aria-expanded", "false");
    expect(button("Open")).toHaveAttribute("type", "button");
    await userEvent.click(button("Open"));
    expect(told.mock.calls).toEqual([[true]]);
    expect(win()).toHaveAccessibleName("Move the boat?");
    expect(win()).toHaveAccessibleDescription("It goes to berth 7.");
    expect(win().tagName).toBe("DIALOG");
    expect(win()).toHaveAttribute("role", "dialog");
    expect(win()).toHaveAttribute("open");
    expect(button("Open")).toHaveAttribute("aria-expanded", "true");
    expect(button("Open")).toHaveAttribute("aria-controls", win().id);
  });

  it("names no description when there is none, takes an id of the client, and hears of a title that comes later", () => {
    const { rerender } = render(<Dialog open><DialogContent /></Dialog>);
    expect(win()).not.toHaveAttribute("aria-labelledby");
    rerender(<Dialog open><DialogContent><DialogTitle id="mine">Later</DialogTitle></DialogContent></Dialog>);
    expect(win()).toHaveAttribute("aria-labelledby", "mine");
    expect(win()).not.toHaveAttribute("aria-describedby");
    rerender(<Dialog open><DialogContent /></Dialog>);
    expect(win()).not.toHaveAttribute("aria-labelledby");
  });

  it("takes the caller's title and description as one element with `asChild`", () => {
    render(<Dialog open><DialogContent><DialogTitle asChild><h3>Small</h3></DialogTitle><DialogDescription asChild><ul><li>First</li></ul></DialogDescription></DialogContent></Dialog>);
    expect(screen.getByText("Small").tagName).toBe("H3");
    expect(win()).toHaveAccessibleName("Small");
    expect(document.getElementById(win().getAttribute("aria-describedby")!)!.tagName).toBe("UL");
  });

  it("lies at the end of the page, whatever it is written in, and takes a ref and attributes", () => {
    const ref = React.createRef<HTMLDialogElement>();
    render(<p><Dialog open><DialogContent ref={ref} data-testid="mine" lang="fi" /></Dialog></p>);
    expect(ref.current).toBe(win());
    expect(win()).toHaveAttribute("lang", "fi");
    expect(win().parentElement!.parentElement).toBe(document.body);
  });

  it("writes the name of each part on its element", () => {
    render(
      <Dialog defaultOpen>
        <DialogTrigger>Open</DialogTrigger>
        <DialogContent><DialogHeader><DialogTitle>T</DialogTitle><DialogDescription>D</DialogDescription></DialogHeader><DialogFooter><DialogClose>Done</DialogClose></DialogFooter></DialogContent>
      </Dialog>,
    );
    for (const name of ["trigger", "content", "header", "title", "description", "footer", "close"]) expect(document.querySelectorAll(`[data-8gn1-dialog-${name}]`), name).toHaveLength(1);
  });

  it("stands on the foundations: large corners, the dialog's border, no shadow, the title in the body typeface", () => {
    render(<Owned />);
    expect(win()).toHaveClass("corner-lg", "border-dialog");
    expect(win().className).not.toMatch(/shadow|rounded/);
    expect(screen.getByText("Berth 14")).toHaveClass("text-title", "role-strong");
    expect(screen.getByText("Berth 14").className).not.toContain("font-display");
  });

  it("scrolls inside itself, clipped to its corners, and a client may give it another place", () => {
    const { unmount } = render(<Owned />);
    expect(win()).toHaveClass("h-auto", "overflow-y-auto", "overflow-x-hidden", "max-h-[calc(var(--seen,100dvh)-(--spacing(8)))]");
    unmount();
    render(<Owned content={{ className: "top-[10vh] max-h-[80vh] translate-y-0 p-0" }} />);
    expect(win()).toHaveClass("top-[10vh]", "max-h-[80vh]", "p-0");
    expect(win().className).not.toMatch(/--seen|--middle|p-5/);
  });

  it("has three sizes, and only the large one has a close button of its own", async () => {
    const widths = { sm: "max-w-96", md: "max-w-112", lg: "max-w-[1100px]" };
    for (const size of ["sm", "md", "lg"] as const) {
      const { unmount } = render(<Owned content={{ size }} />);
      expect(win()).toHaveClass(widths[size]);
      expect(screen.queryAllByRole("button", { name: "Close" })).toHaveLength(size === "lg" ? 1 : 0);
      unmount();
    }
    const { unmount } = render(<Owned />);
    expect(win()).toHaveClass(widths.md);
    unmount();
    render(<Owned content={{ size: "lg", closeLabel: "Schließen" }} />);
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
    await userEvent.click(button("Schließen"));
    expect(win()).toBeNull();
  });

  it("rules off the buttons in every size, from edge to edge", () => {
    for (const size of ["sm", "md", "lg"] as const) {
      const { unmount } = render(<Owned content={{ size }}><DialogFooter data-testid="foot" /></Owned>);
      expect(screen.getByTestId("foot")).toHaveClass("border-t", "border-border");
      expect(screen.getByTestId("foot").classList.contains("-mx-5")).toBe(size !== "lg");
      unmount();
    }
  });

  it("says where its parts belong", () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    for (const [name, part] of [["DialogTrigger", <DialogTrigger key="1" />], ["DialogClose", <DialogClose key="2" />], ["DialogContent", <DialogContent key="3" />]] as const)
      expect(() => render(part)).toThrow(`<${name}> must be inside <Dialog>.`);
    quiet.mockRestore();
  });

  it("a button that closes sends no form", () => {
    const sent = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(<Dialog defaultOpen><DialogContent size="lg"><form onSubmit={sent}><DialogClose>Cancel</DialogClose></form></DialogContent></Dialog>);
    expect(button("Cancel")).toHaveAttribute("type", "button");
    expect(button("Close")).toHaveAttribute("type", "button");
    fireEvent.click(button("Cancel"));
    expect(win()).toBeNull();
    expect(sent).not.toHaveBeenCalled();
  });

  it("does nothing when the client prevents the click", () => {
    render(<Dialog><DialogTrigger onClick={(event) => event.preventDefault()}>Open</DialogTrigger><DialogContent /></Dialog>);
    fireEvent.click(button("Open"));
    expect(win()).toBeNull();
  });
});

describe.each([false, true])("Dialog, what closes it (StrictMode: %s)", (strict) => {
  beforeEach(() => configure({ reactStrictMode: strict }));

  it("Escape closes it, once, and the browser does nothing by itself", () => {
    const told = vi.fn();
    render(<Owned onOpenChange={told} />);
    expect(escape()).toBe(false);
    expect(told.mock.calls).toEqual([[false]]);
    expect(win()).toBeNull();
    expect(escape()).toBe(true);
  });

  it("not a key that is held down, nor one that ends a word in Japanese", () => {
    const told = vi.fn();
    render(<Owned onOpenChange={told} />);
    expect(escape({ repeat: true })).toBe(false);
    escape({ isComposing: true });
    escape({ keyCode: 229 }); // Safari sends the key a moment later, and only marks it.
    expect(told).not.toHaveBeenCalled();
  });

  it("the client may prevent it", () => {
    const told = vi.fn();
    render(<Owned onOpenChange={told} content={{ onEscapeKeyDown: (event) => event.preventDefault() }} />);
    expect(escape()).toBe(false);
    expect(told).not.toHaveBeenCalled();
  });

  it("an owner who refuses is asked again each time, and it stays", () => {
    const told = vi.fn();
    render(<Owned stays onOpenChange={told} />);
    escape();
    escape();
    act(() => void win().dispatchEvent(new Event("cancel", { cancelable: true })));
    expect(told).toHaveBeenCalledTimes(3);
    expect(win()).toHaveAttribute("open");
    expect(win()).toHaveAttribute("data-state", "open");
  });

  it("the way back of a phone asks too, and the `cancel` of a file field in it does not", () => {
    const told = vi.fn();
    render(<Owned onOpenChange={told}><input type="file" aria-label="File" /></Owned>);
    act(() => void field("File").dispatchEvent(new Event("cancel", { bubbles: true })));
    expect(told).not.toHaveBeenCalled();
    const back = new Event("cancel", { cancelable: true });
    act(() => void win().dispatchEvent(back));
    expect(back.defaultPrevented).toBe(true);
    expect(told.mock.calls).toEqual([[false]]);
  });

  it("closed by the browser all the same, it tells the owner, and opens again for one who refuses", () => {
    const told = vi.fn();
    const { rerender } = render(<Owned stays onOpenChange={told} />);
    act(() => closeByBrowser(win()));
    expect(told.mock.calls).toEqual([[false]]);
    expect(win()).toHaveAttribute("open");
    expect(button("One")).toHaveFocus();
    rerender(<Owned key="2" onOpenChange={told} />);
    act(() => closeByBrowser(win()));
    expect(win()).toBeNull();
  });

  it("a press on the shade closes it, and only one that begins and ends there", () => {
    const told = vi.fn();
    render(<Owned onOpenChange={told} />);
    lies(win());
    press(win(), 150);
    press(button("One"), 150);
    press(win(), 150, 20); // Text that is marked, over the edge.
    press(win(), 20, 150);
    expect(told).not.toHaveBeenCalled();
    at(win(), 20, "pointerdown");
    at(win(), 20, "pointerup");
    expect(told).not.toHaveBeenCalled(); // Not before the press is over, or it would go on to the page.
    at(win(), 20, "click");
    expect(told.mock.calls).toEqual([[false]]);
  });

  it("counts where the finger was, and not where the browser says that the click is", () => {
    render(<Owned />);
    lies(win());
    at(win(), 20, "pointerdown");
    at(win(), 20, "pointerup");
    at(win(), 150, "click");
    expect(win()).toBeNull();
  });

  it("a press on the page behind closes it, where a browser lets one through", async () => {
    render(<Owned />);
    await userEvent.click(document.body);
    expect(win()).toBeNull();
  });

  it("one press closes one thing: first the panel in it. What only shows itself does not hold it", async () => {
    render(
      <TooltipProvider>
        <Owned>
          <Popover><PopoverTrigger>More</PopoverTrigger><PopoverContent><button>In it</button></PopoverContent></Popover>
          <Tooltip open><TooltipTrigger><span>What</span></TooltipTrigger><TooltipContent>Words</TooltipContent></Tooltip>
        </Owned>
      </TooltipProvider>,
    );
    const it = document.querySelector<HTMLElement>("[data-8gn1-dialog-content]")!;
    lies(it);
    fireEvent.click(button("More"));
    await settled();
    expect(button("In it")).toHaveFocus();
    press(it, 20);
    await settled();
    expect(screen.queryByRole("button", { name: "In it" })).toBeNull();
    expect(it).toBeInTheDocument();
    press(it, 20);
    expect(it).not.toBeInTheDocument();
  });

  it("Escape closes the panel in it first", async () => {
    render(<Owned><Popover><PopoverTrigger>More</PopoverTrigger><PopoverContent><button>In it</button></PopoverContent></Popover></Owned>);
    fireEvent.click(button("More"));
    await settled();
    escape();
    await settled();
    expect(screen.queryByRole("button", { name: "In it" })).toBeNull();
    expect(win()).toBeInTheDocument();
    escape();
    expect(win()).toBeNull();
  });

  it("also in Safari up to 18, which then asks the dialog to close for the same key", async () => {
    const told = vi.fn();
    render(<Owned onOpenChange={told}><Popover><PopoverTrigger>More</PopoverTrigger><PopoverContent><button>In it</button></PopoverContent></Popover></Owned>);
    const it = document.querySelector<HTMLElement>("[data-8gn1-dialog-content]")!;
    const asks = () => act(() => void it.dispatchEvent(new Event("cancel", { cancelable: true })));
    fireEvent.click(button("More"));
    await settled();
    down();
    await settled();
    expect(screen.queryByRole("button", { name: "In it" })).toBeNull();
    asks();
    expect(told).not.toHaveBeenCalled();
    up();
    asks(); // No key is down now: this is the way back of a phone.
    expect(told.mock.calls).toEqual([[false]]);
  });

  it("nor for the Escape that ends a word, and a key let go in another window is not down for ever", () => {
    const told = vi.fn();
    render(<Owned onOpenChange={told} />);
    down({ isComposing: true });
    cancel();
    expect(told).not.toHaveBeenCalled();
    act(() => void window.dispatchEvent(new Event("blur")));
    cancel();
    expect(told).toHaveBeenCalledTimes(1);
  });

  it("one over the other: each key and each press is for the one on top", () => {
    const lower = vi.fn();
    render(<Owned onOpenChange={lower} content={{ "aria-label": "Lower" }}><Owned content={{ id: "upper" }} /></Owned>);
    escape();
    expect(lower).not.toHaveBeenCalled();
    expect(document.getElementById("upper")).toBeNull();
    escape();
    expect(lower).toHaveBeenCalledTimes(1);
  });

  it("also when the focus is on neither of them", () => {
    const lower = vi.fn();
    render(<><Owned onOpenChange={lower} /><Owned content={{ id: "upper" }} /></>);
    act(() => (document.activeElement as HTMLElement).blur());
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(document.getElementById("upper")).toBeNull();
    expect(lower).not.toHaveBeenCalled();
  });

  it("a window over it that is not ours keeps its Escape", () => {
    const told = vi.fn();
    render(<><Owned onOpenChange={told} /><dialog id="theirs"><button>Theirs</button></dialog></>);
    act(() => document.querySelector<HTMLDialogElement>("#theirs")!.showModal());
    expect(button("Theirs")).toHaveFocus();
    expect(escape()).toBe(true);
    expect(told).not.toHaveBeenCalled();
  });
});

describe.each([false, true])("Dialog, the focus (StrictMode: %s)", (strict) => {
  beforeEach(() => configure({ reactStrictMode: strict }));

  // A table's frame or a box of code is a stop only to be scrolled (#566): no control, so the field after it is first.
  const stop = <div tabIndex={0} data-8gn1-scroll-stop="">A wide table</div>;

  it("passes a part that is a stop only to be scrolled", () => {
    render(
      <Owned>
        {stop}
        <input aria-label="Note" />
      </Owned>,
    );
    expect(screen.getByRole("textbox", { name: "Note" })).toHaveFocus();
  });

  it("passes such a part when a popover opens, too", () => {
    render(
      <Popover open>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent aria-label="Plan">
          {stop}
          <input aria-label="Note" />
        </PopoverContent>
      </Popover>,
    );
    expect(screen.getByRole("textbox", { name: "Note" })).toHaveFocus();
  });

  it("goes to the first control, not to a link, with its words selected", () => {
    const passed = vi.fn();
    render(<Owned><a href="#x" onFocus={passed}>Read</a><input aria-label="Name" defaultValue="Alma" /></Owned>);
    expect(field("Name")).toHaveFocus();
    expect([field("Name").selectionStart, field("Name").selectionEnd]).toEqual([0, 4]);
    expect(passed).not.toHaveBeenCalled(); // The browser alone would have sent it there first.
  });

  it("goes to the window when there is no control", () => {
    render(<Owned>Words</Owned>);
    expect(win()).toHaveFocus();
  });

  it("stays in a field that takes it by itself, and that field never loses it on the way", () => {
    const blur = vi.fn();
    const asked = vi.fn();
    render(<Owned content={{ onOpenAutoFocus: asked }}><button>One</button><input aria-label="Name" autoFocus onBlur={blur} /></Owned>);
    expect(field("Name")).toHaveFocus();
    expect(blur).not.toHaveBeenCalled();
    expect(asked).not.toHaveBeenCalled();
    expect(field("Name")).not.toHaveAttribute("autofocus");
  });

  it("goes where the client sends it", () => {
    render(<Owned content={{ onOpenAutoFocus: (event) => { event.preventDefault(); button("Two").focus(); } }}><button>One</button><button>Two</button></Owned>);
    expect(button("Two")).toHaveFocus();
  });

  it("stays where the client has put it, when the window closes", () => {
    const Page = ({ there }: { there: boolean }) => <><input aria-label="Next" /><button>Before</button>{there && <Owned content={{ onCloseAutoFocus: () => field("Next").focus() }} />}</>;
    const { rerender } = render(<Page there={false} />);
    act(() => button("Before").focus());
    rerender(<Page there />);
    escape();
    expect(field("Next")).toHaveFocus();
  });

  it("goes back when the whole window is taken out while it is open", async () => {
    const Page = ({ there }: { there: boolean }) => <><button>Before</button>{there && <Owned />}</>;
    const { rerender } = render(<Page there={false} />);
    act(() => button("Before").focus());
    rerender(<Page there />);
    expect(button("One")).toHaveFocus();
    rerender(<Page there={false} />);
    expect(win()).toBeNull();
    await settled();
    expect(button("Before")).toHaveFocus();
  });

  it("the control that gets it back hears of it", () => {
    const heard = vi.fn();
    render(<Dialog><DialogTrigger onFocus={heard}>Open</DialogTrigger><DialogContent><DialogClose>Done</DialogClose></DialogContent></Dialog>);
    fireEvent.click(button("Open"));
    fireEvent.click(button("Done"));
    expect(button("Open")).toHaveFocus();
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it("goes on to what had it before, when the trigger can no longer take it", () => {
    const Page = ({ off = false }) => <><button>Before</button><Dialog><DialogTrigger disabled={off}>Open</DialogTrigger><DialogContent><DialogClose>Done</DialogClose></DialogContent></Dialog></>;
    const { rerender } = render(<Page />);
    act(() => button("Before").focus());
    fireEvent.click(button("Open")); // As in Safari, which does not give the focus to a button that is pressed.
    rerender(<Page off />);
    fireEvent.click(button("Done"));
    expect(button("Before")).toHaveFocus();
  });

  it.each(["both at once", "the lower one first", "the lower one first, taken out as a whole"])("two windows that go, %s: back to where the lower one was opened", async (way) => {
    const told = vi.fn();
    const Page = ({ lower, upper }: { lower: boolean; upper: boolean }) => (
      <>
        <button>Before</button>
        {(lower || !way.includes("whole")) && <Dialog open={lower}><DialogContent><button>In the lower</button></DialogContent></Dialog>}
        <Dialog open={upper} onOpenChange={told}><DialogContent><button>In the upper</button></DialogContent></Dialog>
      </>
    );
    const { rerender } = render(<Page lower={false} upper={false} />);
    act(() => button("Before").focus());
    rerender(<Page lower upper={false} />);
    rerender(<Page lower upper />);
    expect(button("In the upper")).toHaveFocus();
    if (way !== "both at once") {
      rerender(<Page lower={false} upper />);
      await settled();
      expect(button("In the upper")).toHaveFocus();
      expect(document.body.style.overflow).toBe("hidden");
      escape(); // The one that is left is the one on top.
      expect(told).toHaveBeenCalledTimes(1);
    }
    rerender(<Page lower={false} upper={false} />);
    await settled();
    expect(button("Before")).toHaveFocus();
    expect(document.body.style.overflow).toBe("");
  });

  it("a window written in another, and both are taken out: back to where the first was opened", async () => {
    const Page = ({ there }: { there: boolean }) => <><button>Before</button>{there && <Owned><button>One</button><Owned><button>Two</button></Owned></Owned>}</>;
    const { rerender } = render(<Page there={false} />);
    act(() => button("Before").focus());
    rerender(<Page there />);
    await settled();
    rerender(<Page there={false} />);
    await settled();
    expect(button("Before")).toHaveFocus();
  });

  it("goes back to the control of a panel, when what had it was in that panel", async () => {
    const Page = () => {
      const [open, setOpen] = React.useState(false);
      return (
        <>
          <Popover><PopoverTrigger>More</PopoverTrigger><PopoverContent><button onClick={() => setOpen(true)}>Ask</button></PopoverContent></Popover>
          <Dialog open={open} onOpenChange={setOpen}><DialogContent aria-label="Sure?"><button>One</button></DialogContent></Dialog>
        </>
      );
    };
    render(<Page />);
    fireEvent.click(button("More"));
    await settled();
    fireEvent.click(button("Ask"));
    await settled();
    expect(button("One")).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Ask" })).toBeNull();
    escape();
    expect(button("More")).toHaveFocus();
  });
});

it("a page from a server that is open at once gets its window without a word", async () => {
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = renderToString(<Owned />);
  const recoverable = vi.fn();
  const root = await act(async () => hydrateRoot(host, <Owned />, { onRecoverableError: recoverable }));
  expect(win()).toHaveAttribute("open");
  expect(button("One")).toHaveFocus();
  expect(recoverable).not.toHaveBeenCalled();
  // Drawn beside a DOM, React 18 warns of layout effects. On a real server it does not: dialog.server.test.tsx.
  expect(errors.mock.calls.filter(([words]) => !String(words).includes("useLayoutEffect does nothing on the server"))).toEqual([]);
  await act(async () => root.unmount());
  expect(win()).toBeNull();
  host.remove();
  errors.mockRestore();
});

describe("Dialog, the closing movement", () => {
  let end: () => void;
  beforeEach(() => {
    HTMLElement.prototype.getAnimations = () => [{ finished: new Promise<void>((done) => (end = done)) } as unknown as Animation];
  });

  it("stays until it has ended, takes no press meanwhile, and then gives the focus back", async () => {
    const done = vi.fn();
    render(<><button>Before</button><Dialog defaultOpen><DialogTrigger>Open</DialogTrigger><DialogContent onCloseAutoFocus={done}><button>One</button></DialogContent></Dialog></>);
    escape();
    expect(win()).toHaveAttribute("data-state", "closed");
    expect(win().inert).toBe(true);
    expect(win()).toHaveClass("data-[state=closed]:opacity-0", "data-[state=closed]:animate-modal-out");
    expect(done).not.toHaveBeenCalled();
    escape(); // Nobody is there to hear it.
    await act(async () => end());
    expect(win()).toBeNull();
    expect(done).toHaveBeenCalledTimes(1);
    expect(button("Open")).toHaveFocus();
  });

  it("opened again before it has ended, it is there again", async () => {
    const Page = ({ open }: { open: boolean }) => <Dialog open={open}><DialogContent><button>One</button></DialogContent></Dialog>;
    const { rerender } = render(<Page open />);
    rerender(<Page open={false} />);
    const first = end;
    rerender(<Page open />);
    rerender(<Page open={false} />);
    await act(async () => first()); // The end of the movement before this one.
    expect(win()).toHaveAttribute("data-state", "closed");
    rerender(<Page open />);
    await act(async () => end());
    expect(win()).toHaveAttribute("data-state", "open");
    expect(win().inert).toBe(false);
    expect(button("One")).toHaveFocus();
  });

  it("one that opens while another leaves gives the focus back to where that one came from", async () => {
    const Page = ({ which }: { which: 0 | 1 | 2 }) => (
      <><button>Before</button>
        <Dialog open={which === 1}><DialogContent aria-label="First"><button>One</button></DialogContent></Dialog>
        <Dialog open={which === 2}><DialogContent aria-label="Second"><button>Two</button></DialogContent></Dialog></>
    );
    const { rerender } = render(<Page which={0} />);
    act(() => button("Before").focus());
    rerender(<Page which={1} />);
    rerender(<Page which={2} />);
    await act(async () => end());
    expect(screen.queryByRole("dialog", { name: "First", hidden: true })).toBeNull();
    expect(button("Two")).toHaveFocus();
    rerender(<Page which={0} />);
    await act(async () => end());
    expect(button("Before")).toHaveFocus();
  });
});

describe("Dialog, the page behind", () => {
  const touch = (el: Element, type: string, ...points: [number, number][]) => {
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.assign(event, { touches: points.map(([clientX, clientY]) => ({ clientX, clientY })) });
    act(() => void el.dispatchEvent(event));
    return event.defaultPrevented;
  };
  const drag = (el: Element, by: number) => {
    touch(el, "touchstart", [150, 150]);
    return touch(el, "touchmove", [150, 150 + by]);
  };

  it("does not scroll while a window is open, and is as it was when the last has gone", () => {
    document.body.style.overflow = "clip";
    const { rerender } = render(<><Dialog open><DialogContent /></Dialog><Dialog open><DialogContent /></Dialog></>);
    expect(document.body.style.overflow).toBe("hidden");
    rerender(<><Dialog open><DialogContent /></Dialog><Dialog open={false}><DialogContent /></Dialog></>);
    expect(document.body.style.overflow).toBe("hidden");
    rerender(<><Dialog open={false}><DialogContent /></Dialog><Dialog open={false}><DialogContent /></Dialog></>);
    expect(document.body.style.overflow).toBe("clip");
    document.body.style.overflow = "";
  });

  it("holds `html` where that is what scrolls", () => {
    document.documentElement.style.overflowY = "scroll";
    const { unmount } = render(<Owned />);
    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(document.body.style.overflow).toBe("");
    unmount();
    expect(document.documentElement.style.overflowY).toBe("scroll");
    document.documentElement.style.overflow = "";
  });

  describe("where it stands when the window has gone", () => {
    const seen = Object.assign(new EventTarget(), { width: 390, height: innerHeight, scale: 1, pageLeft: 0, pageTop: 0 });
    let to: ReturnType<typeof vi.spyOn>;
    let now = 0;
    const scrolled = (y: number, told = true) => {
      Object.defineProperty(window, "scrollY", { configurable: true, value: y });
      if (told) document.dispatchEvent(new Event("scroll"));
    };
    const keyboard = (by: number) => {
      seen.height = innerHeight - by;
      act(() => void seen.dispatchEvent(new Event("resize")));
    };
    beforeEach(() => {
      vi.stubGlobal("visualViewport", seen);
      seen.height = innerHeight;
      to = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
      vi.spyOn(performance, "now").mockImplementation(() => now);
      scrolled(300);
    });
    afterEach(() => {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
      Object.defineProperty(window, "scrollY", { configurable: true, value: 0 });
    });
    const open = () => render(<Owned><input aria-label="Name" /></Owned>);

    it("where it was, when a phone has slid it for the keyboard", () => {
      const { unmount } = open();
      scrolled(420); // Before the page hears of the keyboard.
      keyboard(300);
      now += 5000;
      act(() => field("Name").blur());
      act(() => field("Name").focus()); // A field again, and the browser slides again.
      scrolled(430);
      now += 5000;
      unmount();
      expect(to.mock.calls).toEqual([[{ left: 0, top: 300, behavior: "instant" }]]);
    });

    it("where the client has moved it, when no keyboard came", () => {
      const { unmount } = open();
      scrolled(900);
      unmount();
      expect(to).not.toHaveBeenCalled();
    });

    it.each([true, false])("where the client has moved it, also with the keyboard up (the page was told of it: %s)", (told) => {
      const { unmount } = open();
      scrolled(420);
      keyboard(300);
      now += 5000;
      scrolled(0, told); // To another page of the app, for example.
      unmount();
      expect(to).not.toHaveBeenCalled();
    });
  });

  it("does not jump sideways where scroll bars take room, and leaves no strip beside the shade", () => {
    const html = document.documentElement;
    const wide = vi.spyOn(html, "clientWidth", "get").mockImplementation(() => (document.body.style.overflow === "hidden" ? 1000 : 985));
    document.body.style.paddingRight = "8px";
    const { unmount } = render(<Owned />);
    expect(document.body.style.paddingRight).toBe("calc(23px)");
    expect(html.style.scrollbarGutter ?? "").toBe("");
    unmount();
    expect(document.body.style.paddingRight).toBe("8px");
    wide.mockReturnValue(1000);
    render(<Owned />);
    expect(document.body.style.paddingRight).toBe("8px");
    wide.mockRestore();
    document.body.style.paddingRight = "";
  });

  it("a finger on its way to a window that the keyboard has just moved does not close it", () => {
    const seen = Object.assign(new EventTarget(), { width: 390, height: innerHeight, scale: 1, pageLeft: 0, pageTop: 0 });
    vi.stubGlobal("visualViewport", seen);
    let now = 0;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    const told = vi.fn();
    render(<Owned onOpenChange={told} stays />);
    now = 5000;
    // In the middle of 658 seen it lies from 238 to 419, and above the keyboard from 101 to 282, as on the phone of the iOS check.
    win().getBoundingClientRect = () => new DOMRect(16, win().style.getPropertyValue("--middle") ? 101 : 238, 361, 181);
    const tap = (clientY: number) => {
      for (const type of ["pointerdown", "pointerup", "click"]) act(() => void win().dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: 196, clientY })));
      return told.mock.calls.splice(0).length;
    };
    const keyboard = (by: number) => {
      seen.height = innerHeight - by;
      act(() => void seen.dispatchEvent(new Event("resize")));
    };
    expect(tap(331)).toBe(0); // It stands there.
    expect(tap(200)).toBe(1);
    keyboard(innerHeight - 384);
    expect(tap(331)).toBe(0); // It stood there a moment ago.
    expect(tap(450)).toBe(1); // It never stood there.
    now += 1500;
    expect(tap(331)).toBe(1);
    expect(tap(200)).toBe(0);
    keyboard(0);
    expect(tap(150)).toBe(0); // The other way round, when the keyboard goes.
    now += 1500;
    expect(tap(150)).toBe(1);
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("a finger moves what can scroll in the window, and nothing else", () => {
    render(<Owned><div data-testid="list" style={{ overflowY: "auto" }}><p>Row</p></div><p>Words</p></Owned>);
    const list = screen.getByTestId("list");
    Object.defineProperties(list, { clientHeight: { value: 100 }, scrollHeight: { value: 300 } });
    expect(drag(screen.getByText("Words"), -40)).toBe(true);
    expect(drag(screen.getByText("Row"), -40)).toBe(false);
    expect(drag(screen.getByText("Row"), 40)).toBe(true); // It stands at its top.
    list.scrollTop = 200;
    expect(drag(screen.getByText("Row"), 40)).toBe(false);
    expect(drag(screen.getByText("Row"), -40)).toBe(true); // And now at its end.
    expect(touch(screen.getByText("Words"), "touchmove", [1, 1], [2, 2])).toBe(false); // Two fingers zoom.
    escape();
    expect(drag(document.body, -40)).toBe(false);
  });

  it("stands above the keyboard of a phone, no taller than what is left", async () => {
    const seen = Object.assign(new EventTarget(), { width: 390, height: innerHeight, scale: 1, pageLeft: 0, pageTop: 0 });
    vi.stubGlobal("visualViewport", seen);
    render(<Owned />);
    const has = (name: string) => win().style.getPropertyValue(name);
    let higher = 0;
    win().getBoundingClientRect = () => new DOMRect(0, (parseFloat(has("--middle")) || innerHeight / 2) - higher - 50, 100, 100);
    const covers = (by: number) => {
      seen.height = innerHeight - by;
      act(() => void seen.dispatchEvent(new Event("resize")));
    };
    covers(15); // A scroll bar.
    expect(has("--seen") + has("--middle")).toBe("");
    const show = (button("One").scrollIntoView = vi.fn());
    button("One").getBoundingClientRect = () => new DOMRect(0, 500, 10, 10);
    covers(innerHeight - 400);
    expect(show).toHaveBeenCalledWith({ block: "nearest" }); // It has the focus, and lay under the new edge.
    expect([has("--seen"), has("--middle")]).toEqual(["400px", "200px"]);
    // iOS slides the page a moment later, and draws the window 60 higher than its numbers say.
    higher = 60;
    await waitFor(() => expect(has("--middle")).toBe("260px"));
    higher = 0;
    await waitFor(() => expect(has("--middle")).toBe("200px"));
    covers(0);
    expect(has("--seen") + has("--middle")).toBe("");
    // A client's own place is left alone.
    win().getBoundingClientRect = () => new DOMRect(0, 10, 100, 100);
    covers(innerHeight - 400);
    await settled();
    expect(has("--middle")).toBe("200px");
    vi.unstubAllGlobals();
  });
});

describe("Dialog where the browser cannot open one over the page, as in many tests", () => {
  beforeEach(() => take.pop()!());

  it("is there, the page beside it is hidden from a screen reader, and comes back", async () => {
    render(<><button>Behind</button><Dialog><DialogTrigger>Open</DialogTrigger><DialogContent><DialogTitle>T</DialogTitle><button>One</button></DialogContent></Dialog></>);
    await userEvent.click(button("Open"));
    expect(screen.getByRole("dialog", { name: "T" })).toBeVisible();
    expect(button("One")).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Behind" })).toBeNull();
    escape();
    expect(screen.getByRole("button", { name: "Behind" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: "Open" })).toHaveFocus());
  });

  it("opened again while it closes, it takes presses again", () => {
    HTMLElement.prototype.getAnimations = () => [{ finished: new Promise(() => {}) } as unknown as Animation];
    const Page = ({ open }: { open: boolean }) => <Dialog open={open}><DialogContent /></Dialog>;
    const { rerender } = render(<Page open />);
    rerender(<Page open={false} />);
    expect(win().inert).toBe(true);
    rerender(<Page open />);
    expect(win().inert).toBe(false);
  });

  it("the Tab key goes round in it", async () => {
    render(<><Owned><button>One</button><button>Two</button></Owned><button>Behind</button></>);
    await userEvent.tab();
    expect(button("Two")).toHaveFocus();
    await userEvent.tab();
    expect(button("One")).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(button("Two")).toHaveFocus();
  });
});
