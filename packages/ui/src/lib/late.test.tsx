import { act, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "../components/combobox/combobox";
import { ConfirmDialog } from "../components/confirm-dialog/confirm-dialog";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "../components/dialog/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../components/dropdown-menu/dropdown-menu";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "../components/hover-card/hover-card";
import { Popover, PopoverContent, PopoverTrigger } from "../components/popover/popover";
import { Toast, ToastDescription, ToastProvider, ToastTitle, ToastViewport } from "../components/toast/toast";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../components/tooltip/tooltip";
import { givePopover } from "./testing/give-popover";

// Content that loads late, with no boundary of its own, in every kind of panel (#758). The app has one around the whole
// page: before, that one heard it, and the page was put away or stopped with "Maximum update depth exceeded".

/** A part whose code comes when `come` is called, or fails to. */
function late(words = "Late words") {
  let come!: () => void;
  let fail!: () => void;
  const Part = React.lazy(
    () =>
      new Promise<{ default: () => React.ReactNode }>((done, no) => {
        come = () => done({ default: () => <span>{words}</span> });
        fail = () => no(new Error("no code"));
      }),
  );
  return { Part, come: () => act(async () => come()), fail: () => act(async () => fail()) };
}

interface Root {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const KINDS = {
  HoverCard: (inside: React.ReactNode, root: Root, trigger = true) => (
    <HoverCard {...root}>
      {trigger && <HoverCardTrigger>Trigger</HoverCardTrigger>}
      <HoverCardContent>{inside}</HoverCardContent>
    </HoverCard>
  ),
  Tooltip: (inside: React.ReactNode, root: Root, trigger = true) => (
    <TooltipProvider>
      <Tooltip {...root}>
        {trigger && <TooltipTrigger>Trigger</TooltipTrigger>}
        <TooltipContent>{inside}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  ),
  DropdownMenu: (inside: React.ReactNode, root: Root, trigger = true) => (
    <DropdownMenu {...root}>
      {trigger && <DropdownMenuTrigger>Trigger</DropdownMenuTrigger>}
      <DropdownMenuContent>
        <DropdownMenuItem>{inside}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
  Popover: (inside: React.ReactNode, root: Root, trigger = true) => (
    <Popover {...root}>
      {trigger && <PopoverTrigger>Trigger</PopoverTrigger>}
      <PopoverContent>{inside}</PopoverContent>
    </Popover>
  ),
  Dialog: (inside: React.ReactNode, root: Root, trigger = true) => (
    <Dialog {...root}>
      {trigger && <DialogTrigger>Trigger</DialogTrigger>}
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>Title</DialogTitle>
        {inside}
      </DialogContent>
    </Dialog>
  ),
};

const App = ({ children }: { children: React.ReactNode }) => (
  <React.Suspense fallback={<p>The app is loading</p>}>
    <p>The page</p>
    {children}
  </React.Suspense>
);

/** The page is there, and was not put away. */
const stands = () => {
  expect(screen.queryByText("The app is loading")).toBeNull();
  expect(screen.getByText("The page").style.display).toBe("");
};
const trigger = () => screen.getByRole("button", { name: "Trigger", hidden: true });
const press = (key: string, on: Element = document.activeElement!) => act(() => void fireEvent.keyDown(on, { key }));
const pressOn = (el: Element) =>
  act(() => {
    fireEvent.pointerDown(el);
    fireEvent.pointerUp(el);
  });

let take = () => {};
beforeEach(() => void (take = givePopover()));
afterEach(() => take());

describe.each(Object.entries(KINDS))("%s with content that loads late", (kind, draw) => {
  const hovers = kind === "HoverCard" || kind === "Tooltip";

  it.each([false, true])("open from the start, in StrictMode: %s, and comes when it is there", async (strict) => {
    const { Part, come } = late();
    const page = <App>{draw(<Part />, { defaultOpen: true })}</App>;
    render(strict ? <React.StrictMode>{page}</React.StrictMode> : page);
    await act(async () => {});
    stands();
    await come();
    stands();
    expect(screen.getByText("Late words")).toBeDefined();
  });

  it("opened and closed again before it has come: it does not come, and opens again", async () => {
    const { Part, come } = late();
    const onOpenChange = vi.fn();
    const view = render(<App>{draw(<Part />, { open: false, onOpenChange })}</App>);
    const set = (open: boolean) => act(async () => view.rerender(<App>{draw(<Part />, { open, onOpenChange })}</App>));
    await set(true);
    stands();
    await set(false);
    await come();
    expect(screen.queryByText("Late words")).toBeNull();
    await set(true);
    expect(screen.getByText("Late words")).toBeDefined();
    stands();
  });

  it("the Escape key closes it while it loads", async () => {
    const { Part, come } = late();
    const onOpenChange = vi.fn();
    render(<App>{draw(<Part />, { defaultOpen: true, onOpenChange })}</App>);
    await act(async () => {});
    await press("Escape", document.body);
    expect(onOpenChange.mock.calls).toEqual([[false]]);
    await come();
    expect(screen.queryByText("Late words")).toBeNull();
  });

  // A hover card and a tooltip close by what their trigger hears, which is there all along.
  it.skipIf(hovers)("a press elsewhere closes it while it loads, if that closes it when it is there", async () => {
    const { Part } = late();
    const onOpenChange = vi.fn();
    render(<App>{draw(<Part />, { defaultOpen: true, onOpenChange })}</App>);
    await act(async () => {});
    await pressOn(trigger());
    expect(onOpenChange).not.toHaveBeenCalled();
    await pressOn(screen.getByText("The page"));
    expect(onOpenChange.mock.calls).toEqual(kind === "Dialog" ? [] : [[false]]);
  });

  it("content that fails to load reaches the app's error boundary, and the page lives", async () => {
    const { Part, fail } = late();
    class Caught extends React.Component<{ children: React.ReactNode }, { error?: string }> {
      state: { error?: string } = {};
      static getDerivedStateFromError = (error: Error) => ({ error: error.message });
      render() {
        return this.state.error ? <p>Caught {this.state.error}</p> : this.props.children;
      }
    }
    const said = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <>
        <p>Beside</p>
        <Caught>
          <App>{draw(<Part />, { defaultOpen: true })}</App>
        </Caught>
      </>,
    );
    await act(async () => {});
    await fail();
    expect(screen.getByText("Caught no code")).toBeDefined();
    expect(screen.getByText("Beside")).toBeDefined();
    said.mockRestore();
  });

  it("the trigger leaves the page while it loads", async () => {
    const { Part, come } = late();
    const view = render(<App>{draw(<Part />, { defaultOpen: true })}</App>);
    await act(async () => {});
    view.rerender(<App>{draw(<Part />, { defaultOpen: true }, false)}</App>);
    await come();
    stands();
  });

  it("two at once: when both have come, what is there is what would be there with content at once", async () => {
    const words = () => ["First words", "Second words"].filter((one) => screen.queryByText(one));
    const two = (a: React.ReactNode, b: React.ReactNode) => (
      <App>
        {draw(a, { defaultOpen: true })}
        {draw(b, { defaultOpen: true })}
      </App>
    );
    const ready = render(two("First words", "Second words"));
    await act(async () => {});
    const atOnce = words();
    ready.unmount();
    const first = late("First words");
    const second = late("Second words");
    render(two(<first.Part />, <second.Part />));
    await act(async () => {});
    await second.come();
    stands();
    await first.come();
    stands();
    expect(words()).toEqual(atOnce);
    expect(atOnce.length).toBeGreaterThan(0);
  });

  it("loads late only the second time it opens", async () => {
    const { Part, come } = late();
    const view = render(<App>{draw("Here at once", { open: true })}</App>);
    const set = (open: boolean, inside: React.ReactNode) => act(async () => view.rerender(<App>{draw(inside, { open })}</App>));
    await set(false, "Here at once");
    await set(true, <Part />);
    stands();
    await come();
    stands();
    expect(screen.getByText("Late words")).toBeDefined();
  });

  it("inside a Dialog", async () => {
    const { Part, come } = late();
    render(
      <App>
        <Dialog defaultOpen>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>Around</DialogTitle>
            {draw(<Part />, { defaultOpen: true })}
          </DialogContent>
        </Dialog>
      </App>,
    );
    await act(async () => {});
    stands();
    expect(screen.getByText("Around")).toBeDefined();
    await come();
    stands();
    expect(screen.getByText("Late words")).toBeDefined();
  });

  it("drawn by a server and hydrated", async () => {
    const { Part, come } = late();
    const words = { default: () => <span>Late words</span> };
    const Ready = React.lazy(() => ({ then: (done: (part: typeof words) => void) => done(words) }) as unknown as Promise<typeof words>);
    const page = document.body.appendChild(document.createElement("div"));
    onTestFinished(() => page.remove());
    // A server sends what is there; only the popover draws its panel there, and this one's code is ready on it.
    page.innerHTML = renderToString(<App>{draw(<Ready />, { defaultOpen: true })}</App>);
    const heard = vi.fn();
    const root = await act(async () => hydrateRoot(page, <App>{draw(<Part />, { defaultOpen: true })}</App>, { onRecoverableError: heard }));
    await come();
    stands();
    expect(screen.getByText("Late words")).toBeDefined();
    expect(heard).not.toHaveBeenCalled();
    act(() => root.unmount());
  });
});

describe("a field with a list, with an item that loads late", () => {
  const Field = ({ Part }: { Part: React.ComponentType }) => (
    <Combobox defaultValue="a">
      <ComboboxInput aria-label="Fruit" />
      <ComboboxContent>
        <ComboboxItem value="a">Apple</ComboboxItem>
        <ComboboxItem value="b">
          <Part />
        </ComboboxItem>
      </ComboboxContent>
    </Combobox>
  );

  it("the page stays, and the field has its words when the item has come", async () => {
    const { Part, come } = late("Banana");
    render(
      <React.StrictMode>
        <App>
          <Field Part={Part} />
        </App>
      </React.StrictMode>,
    );
    await act(async () => {});
    stands();
    await come();
    stands();
    expect(screen.getByRole<HTMLInputElement>("combobox").value).toBe("Apple");
  });
});

describe("the keys while it loads", () => {
  it("DropdownMenu: Enter and then ArrowDown keep it open, and the first item gets the focus when it comes", async () => {
    const { Part, come } = late();
    render(
      <App>
        <DropdownMenu>
          <DropdownMenuTrigger>Trigger</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem>
              <Part />
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </App>,
    );
    act(() => trigger().focus());
    await press("Enter");
    await press("ArrowDown");
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
    await come();
    expect(document.activeElement).toBe(screen.getByRole("menuitem"));
  });

  it("DropdownMenu: closed by the app while it loads, its content does not pull the focus to the trigger later", async () => {
    const { Part, come } = late();
    const menu = (open: boolean) => (
      <App>
        <DropdownMenu open={open}>
          <DropdownMenuTrigger>Trigger</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem>
              <Part />
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </App>
    );
    const view = render(menu(true));
    await act(async () => {});
    await act(async () => view.rerender(menu(false)));
    await come();
    expect(document.activeElement).toBe(document.body);
  });

  it("DropdownMenu: a press on the page just as its content comes leaves the focus there", async () => {
    const { Part } = late();
    const Menu = () => {
      const [open, setOpen] = React.useState(true);
      return (
        <DropdownMenu open={open} onOpenChange={setOpen}>
          <DropdownMenuTrigger>Trigger</DropdownMenuTrigger>
          <DropdownMenuContent>{open && <Part />}</DropdownMenuContent>
        </DropdownMenu>
      );
    };
    render(<App><Menu /></App>);
    await act(async () => {});
    await pressOn(screen.getByText("The page"));
    expect(trigger().getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(document.body);
  });

  it("Dialog: the Escape key stays with it, and one that is prevented keeps it", async () => {
    const { Part } = late();
    const onOpenChange = vi.fn();
    const beside = vi.fn();
    window.addEventListener("keydown", beside);
    render(
      <App>
        <Dialog defaultOpen onOpenChange={onOpenChange}>
          <DialogContent aria-describedby={undefined} onEscapeKeyDown={(event) => event.preventDefault()}>
            <Part />
          </DialogContent>
        </Dialog>
      </App>,
    );
    await act(async () => {});
    await press("Escape", document.body);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(beside).not.toHaveBeenCalled();
    window.removeEventListener("keydown", beside);
  });

  it("ConfirmDialog: words that load late", async () => {
    const { Part, come } = late();
    render(
      <App>
        <ConfirmDialog open title="Remove?" description={<Part />} confirmLabel="Remove" onConfirm={() => {}} onOpenChange={() => {}} />
      </App>,
    );
    await act(async () => {});
    stands();
    await come();
    expect(screen.getByText("Late words")).toBeDefined();
  });
});

describe("a toast with words that load late", () => {
  const toasts = (title: React.ReactNode, onOpenChange?: (open: boolean) => void) => (
    <App>
      <ToastProvider duration={1000}>
        <Toast>
          <ToastTitle>First</ToastTitle>
        </Toast>
        <Toast onOpenChange={onOpenChange}>
          <ToastTitle>{title}</ToastTitle>
        </Toast>
        <ToastViewport />
      </ToastProvider>
    </App>
  );
  const all = () => [...document.querySelectorAll<HTMLElement>("[data-8gn1-toast]")];
  const seen = () => all().filter((el) => !el.hidden);

  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    act(() => void vi.runOnlyPendingTimers());
    vi.useRealTimers();
  });
  const wait = (ms: number) => act(async () => void vi.advanceTimersByTime(ms));

  it.each([false, true])("the page and the other toast stay, and its time starts when it is seen; StrictMode: %s", async (strict) => {
    const { Part, come } = late();
    const onOpenChange = vi.fn();
    const page = toasts(<Part />, onOpenChange);
    render(strict ? <React.StrictMode>{page}</React.StrictMode> : page);
    await wait(0);
    stands();
    // The one that is there is whole and in front: nothing unseen lies over it.
    expect(seen().map((el) => [el.textContent, el.dataset.behind])).toEqual([["First", undefined]]);
    await wait(5000);
    expect(onOpenChange).not.toHaveBeenCalled();
    await come();
    stands();
    expect(seen().map((el) => el.textContent)).toContain("Late words");
    await wait(900);
    expect(onOpenChange).not.toHaveBeenCalled();
    await wait(200);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("closed by its owner before its words have come, it does not come", async () => {
    const { Part, come } = late();
    const one = (open: boolean) => (
      <App>
        <ToastProvider>
          <Toast open={open}>
            <ToastDescription>
              <Part />
            </ToastDescription>
          </Toast>
          <ToastViewport />
        </ToastProvider>
      </App>
    );
    const view = render(one(true));
    await wait(0);
    view.rerender(one(false));
    await come();
    await wait(1000);
    expect(all()).toHaveLength(0);
  });

  it("words that load late in a toast that is seen stop its time until they have come", async () => {
    const { Part, come } = late();
    const onOpenChange = vi.fn();
    const view = render(toasts("Here", onOpenChange));
    await wait(600);
    view.rerender(toasts(<Part />, onOpenChange));
    await wait(5000);
    stands();
    expect(onOpenChange).not.toHaveBeenCalled();
    await come();
    await wait(500);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

describe("while it loads, the smaller things", () => {
  it("an Escape that ends a word being written in Japanese closes nothing", async () => {
    const { Part } = late();
    const onOpenChange = vi.fn();
    render(
      <App>
        <Popover defaultOpen onOpenChange={onOpenChange}>
          <PopoverTrigger>Trigger</PopoverTrigger>
          <PopoverContent>
            <Part />
          </PopoverContent>
        </Popover>
      </App>,
    );
    await act(async () => {});
    act(() => void fireEvent.keyDown(document.body, { key: "Escape", isComposing: true }));
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("Dialog: after a press that gave the button no focus, Escape puts it there", async () => {
    const { Part } = late();
    render(
      <App>
        <Dialog>
          <DialogTrigger>Trigger</DialogTrigger>
          <DialogContent aria-describedby={undefined}>
            <Part />
          </DialogContent>
        </Dialog>
      </App>,
    );
    await act(async () => void fireEvent.click(trigger())); // as Safari: the focus stays on the page
    expect(document.activeElement).toBe(document.body);
    await press("Escape", document.body);
    expect(document.activeElement).toBe(trigger());
  });

  it("a toast that is not seen yet leaves the place of the toasts away", async () => {
    const { Part } = late();
    render(
      <App>
        <ToastProvider>
          <Toast>
            <ToastTitle>
              <Part />
            </ToastTitle>
          </Toast>
          <ToastViewport />
        </ToastProvider>
      </App>,
    );
    await act(async () => {});
    expect(document.querySelector("[data-8gn1-toast-viewport]")!.className).toMatch(/(^| )hidden( |$)/);
  });
});

describe("what was there stays while new content of it loads", () => {
  const dialog = (more: React.ReactNode, root: Root) => (
    <App>
      <Dialog {...root}>
        <DialogTrigger>Trigger</DialogTrigger>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Title</DialogTitle>
          <input aria-label="Name" />
          {more}
        </DialogContent>
      </Dialog>
    </App>
  );
  const box = () => document.querySelector<HTMLDialogElement>("dialog");

  it("Dialog: the window is seen and dead, and alive again when the part has come", async () => {
    const { Part, come } = late();
    const view = render(dialog(null, { open: true }));
    await act(async () => view.rerender(dialog(<Part />, { open: true })));
    stands();
    expect(box()!.style.display).toBe("");
    expect(screen.getByLabelText<HTMLElement>("Name").inert).toBe(true);
    expect(document.body.style.overflow).toBe("hidden");
    await come();
    expect(screen.getByLabelText<HTMLElement>("Name").inert).toBe(false);
    expect(screen.getByText("Late words")).toBeDefined();
  });

  it.each(["the app", "the Escape key", "the way back of a phone"])("Dialog: closed by %s while the part loads, the page is alive", async (by) => {
    const { Part, come } = late();
    const onOpenChange = vi.fn();
    const view = render(dialog(null, { open: true, onOpenChange }));
    await act(async () => view.rerender(dialog(<Part />, { open: true, onOpenChange })));
    if (by === "the app") await act(async () => view.rerender(dialog(<Part />, { open: false, onOpenChange })));
    else {
      if (by === "the Escape key") await press("Escape", document.body);
      else await act(async () => void box()!.dispatchEvent(new Event("cancel", { cancelable: true })));
      expect(onOpenChange.mock.calls).toEqual([[false]]);
      await act(async () => view.rerender(dialog(<Part />, { open: false, onOpenChange })));
    }
    expect(box()).toBeNull();
    expect(document.body.style.overflow).toBe("");
    await come();
    expect(box()).toBeNull();
  });

  it("Popover: it stays with what was written, a press in it leaves it, a press beside closes it", async () => {
    const { Part, come } = late();
    const onOpenChange = vi.fn();
    const panel = (more: React.ReactNode) => (
      <App>
        <Popover defaultOpen onOpenChange={onOpenChange}>
          <PopoverTrigger>Trigger</PopoverTrigger>
          <PopoverContent>
            <input aria-label="Words" />
            {more}
          </PopoverContent>
        </Popover>
      </App>
    );
    const view = render(panel(null));
    await act(async () => {});
    const field = screen.getByRole<HTMLInputElement>("textbox");
    fireEvent.change(field, { target: { value: "mine" } });
    await act(async () => view.rerender(panel(<Part />)));
    stands();
    expect(field.closest<HTMLElement>("[data-8gn1-popover-content]")!.style.display).toBe("");
    await pressOn(field);
    expect(onOpenChange).not.toHaveBeenCalled();
    await come();
    expect(field.value).toBe("mine");
    await act(async () => view.rerender(panel(<Part />)));
    expect(screen.getByText("Late words")).toBeDefined();
  });

  it("Popover: a press beside closes the one that stays", async () => {
    const { Part } = late();
    const onOpenChange = vi.fn();
    const panel = (more: React.ReactNode) => (
      <App>
        <Popover defaultOpen onOpenChange={onOpenChange}>
          <PopoverContent>{more}</PopoverContent>
          <PopoverTrigger>Trigger</PopoverTrigger>
        </Popover>
      </App>
    );
    const view = render(panel(null));
    await act(async () => {});
    await act(async () => view.rerender(panel(<Part />)));
    await pressOn(screen.getByText("The page"));
    expect(onOpenChange.mock.calls).toEqual([[false]]);
  });
});
