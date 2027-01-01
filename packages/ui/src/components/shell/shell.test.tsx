import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { giveDialog as giveShowModal } from "../../lib/testing/give-dialog";
import { givePopover } from "../../lib/testing/give-popover";
import { Breadcrumb, Breadcrumbs } from "../breadcrumbs/breadcrumbs";
import { Density } from "../density/density";
import { Button } from "../button/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "../dialog/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../dropdown-menu/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../tooltip/tooltip";
import { Shell, ShellActions, ShellBar, ShellBrand, ShellMain, ShellNav, ShellNavFooter, ShellNavGroup, ShellNavItem, ShellNavSection, ShellSplash, type ShellNavSectionProps, type ShellProps } from "./shell";

/** A window of this width. jsdom has none: it answers no media query at all. */
let resize: (width: number) => void = () => {};
/** As in a browser: each part hears of the new width by itself, one after another, and may draw before the next one does. */
let resizeInTurn: (width: number) => Promise<void> = async () => {};
function windowOf(width: number) {
  const listeners = new Set<() => void>();
  let now = width;
  const matches = (query: string) => {
    if (query === "not all and (min-width: 64rem)") return now < 1024;
    if (query === "(width < 40rem)") return now < 640;
    return false;
  };
  window.matchMedia = ((query: string) => ({
    media: query,
    get matches() {
      return matches(query);
    },
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  })) as unknown as typeof window.matchMedia;
  resize = (next) =>
    act(() => {
      now = next;
      for (const fn of listeners) fn();
    });
  resizeInTurn = async (next) => {
    now = next;
    for (const fn of [...listeners]) await act(async () => (fn(), new Promise((ok) => setTimeout(ok, 5))));
  };
}

const Frame = ({ children, main, trail = <Breadcrumb current>Files</Breadcrumb>, ...props }: ShellProps & { main?: React.HTMLAttributes<HTMLElement>; trail?: React.ReactNode }) => (
  <TooltipProvider>
    <Shell data-testid="shell" {...props}>
      <ShellNav label="Main">
        <ShellBrand name="Harbour" href="#home" />
        {children ?? (
          <ShellNavGroup label="Work">
            <ShellNavItem href="#tasks" icon={<svg />} badge="12">
              Tasks
            </ShellNavItem>
            <ShellNavItem href="#files" icon={<svg />} current>
              Files
            </ShellNavItem>
          </ShellNavGroup>
        )}
      </ShellNav>
      <ShellBar>
        <Breadcrumbs>{trail}</Breadcrumbs>
        <ShellActions>
          <button type="button">New file</button>
        </ShellActions>
      </ShellBar>
      <ShellMain {...main}>
        <button type="button">In the page</button>
      </ShellMain>
    </Shell>
  </TooltipProvider>
);
const shell = () => screen.getByTestId("shell");
const foldedNow = () => shell().getAttribute("data-nav-folded");
const fold = () => screen.getByRole("button", { name: "Fold the navigation" });
const open = () => screen.getByRole("button", { name: "Open the navigation" });
const tips = () => screen.queryAllByRole("tooltip", { hidden: true }).filter((el) => el.dataset.state !== "closed");

const realMatchMedia = window.matchMedia;
beforeEach(() => windowOf(1280));
afterEach(() => {
  window.matchMedia = realMatchMedia;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the frame", () => {
  it("has the three places, each a landmark, and names the navigation", () => {
    render(<Frame />);
    expect(screen.getByRole("navigation", { name: "Main" })).toBeInTheDocument();
    expect(screen.getByRole("banner")).toContainElement(screen.getByRole("heading", { level: 1, name: "Files" }));
    expect(screen.getByRole("main")).toContainElement(screen.getByText("In the page"));
  });

  it("writes the names of the parts on their elements, and the frame's own value", () => {
    render(<Frame />);
    expect(shell()).toHaveAttribute("data-8gn1-shell", "nav=side");
    for (const [name, value] of [["nav", ""], ["brand", ""], ["nav-group", ""], ["bar", ""], ["actions", ""], ["main", ""]]) {
      expect(shell().querySelector(`[data-8gn1-shell-${name}]`), name).toHaveAttribute(`data-8gn1-shell-${name}`, value);
    }
    expect(screen.getByRole("link", { name: "Files" })).toHaveAttribute("data-8gn1-shell-nav-item", "current");
    expect(screen.getByRole("link", { name: "Tasks 12" })).toHaveAttribute("data-8gn1-shell-nav-item", "");
  });

  it("is as tall as the window, and only the page and the navigation scroll", () => {
    render(<Frame />);
    expect(shell()).toHaveClass("sm:h-dvh", "sm:grid-rows-[auto_minmax(0,1fr)]");
    expect(screen.getByRole("main")).toHaveClass("sm:overflow-y-auto", "relative");
    expect(screen.getByRole("navigation", { name: "Main" })).toHaveClass("overflow-y-auto", "relative");
  });

  it("writes no size of its own as a number", () => {
    render(<Frame />);
    for (const el of [shell(), ...shell().querySelectorAll("*")]) {
      expect(el.getAttribute("class") ?? "").not.toMatch(/\[\d+(\.\d+)?(px|rem|em)\]|\btext-(xs|sm|base|lg)\b|\brounded-(sm|md|lg)\b/);
    }
  });

  it.each([
    ["ShellNav", <ShellNav label="Main" />],
    ["ShellBrand", <ShellBrand name="Harbour" />],
    ["ShellNavGroup", <ShellNavGroup label="Work" />],
    ["ShellNavItem", <ShellNavItem href="#tasks">Tasks</ShellNavItem>],
    ["ShellNavSection", <ShellNavSection label="Projects" />],
    ["ShellNavFooter", <ShellNavFooter />],
    ["ShellBar", <ShellBar />],
    ["ShellActions", <ShellActions />],
    ["ShellMain", <ShellMain />],
  ])("%s says so when it stands outside a Shell", (name, element) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(element)).toThrow(`<${name}> must be inside <Shell>.`);
  });

  it("gives every part the caller's attributes, classes and ref", () => {
    const refs: Record<string, unknown> = {};
    const keep = (name: string) => (node: unknown) => {
      if (node) refs[name] = node;
    };
    const mine = (name: string) => ({ ref: keep(name), title: name, className: "mine" });
    render(
      <TooltipProvider>
        <Shell {...mine("shell")}>
          <ShellNav label="Main" {...mine("nav")}>
            <ShellBrand name="Harbour" {...mine("brand")} />
            <ShellNavGroup label="Work" {...mine("group")}>
              <ShellNavItem href="#tasks" {...mine("item")}>
                Tasks
              </ShellNavItem>
            </ShellNavGroup>
            <ShellNavSection label="Projects" {...mine("section")} />
            <ShellNavFooter {...mine("footer")} />
          </ShellNav>
          <ShellBar {...mine("bar")}>
            <ShellActions {...mine("actions")} />
          </ShellBar>
          <ShellMain {...mine("main")} />
        </Shell>
      </TooltipProvider>,
    );
    for (const name of ["shell", "nav", "brand", "group", "item", "section", "footer", "bar", "actions", "main"]) {
      expect(refs[name], name).toBe(screen.getByTitle(name));
      expect(screen.getByTitle(name), name).toHaveClass("mine");
    }
  });
});

describe("a long navigation", () => {
  it("holds the mark at its top, and stops a place with the focus below it", () => {
    render(<Frame />);
    expect(screen.getByRole("link", { name: "Harbour" })).toHaveClass("sticky", "top-0");
    expect(screen.getByRole("navigation", { name: "Main" })).toHaveClass("scroll-pt-14");
  });

  it("stops a place with the focus above the account, however tall the account is", () => {
    const watched = new Map<Element, () => void>();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        private own: Element[] = [];
        constructor(private tell: () => void) {}
        observe(el: Element) {
          this.own.push(el);
          watched.set(el, this.tell);
        }
        disconnect() {
          for (const el of this.own) watched.delete(el);
        }
      },
    );
    const { unmount } = render(
      <Frame>
        <ShellNavFooter data-testid="account">Account</ShellNavFooter>
      </Frame>,
    );
    const [account, nav] = [screen.getByTestId("account"), screen.getByRole("navigation", { name: "Main" })];
    expect(account).toHaveClass("sticky", "bottom-0");
    for (const height of [53, 91]) {
      vi.spyOn(account, "offsetHeight", "get").mockReturnValue(height);
      watched.get(account)!();
      expect(nav.style.scrollPaddingBottom).toBe(`${height}px`);
    }
    unmount();
    expect(watched.has(account)).toBe(false);
  });
});

describe("the link past the navigation", () => {
  it("is the first thing the Tab key reaches, and moves the focus into the page", async () => {
    render(<Frame />);
    await userEvent.tab();
    const skip = screen.getByRole("link", { name: "Skip to content" });
    expect(skip).toHaveFocus();
    expect(skip).toHaveAttribute("href", `#${screen.getByRole("main").id}`);
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("main")).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByText("In the page")).toHaveFocus();
  });

  it("leaves the address alone, so an app that keeps its place there does not go astray", () => {
    render(<Frame />);
    expect(fireEvent.click(screen.getByRole("link", { name: "Skip to content" }))).toBe(false);
  });

  it("follows an id of the caller's", () => {
    const { rerender } = render(<Frame main={{ id: "page" }} />);
    const skip = screen.getByRole("link", { name: "Skip to content" });
    expect(screen.getByRole("main")).toHaveAttribute("id", "page");
    expect(skip).toHaveAttribute("href", "#page");
    rerender(<Frame main={{}} />);
    expect(screen.getByRole("main").id).not.toBe("page");
    expect(skip).toHaveAttribute("href", `#${screen.getByRole("main").id}`);
  });

  it("does not put the page itself in the way of the Tab key", () => {
    render(<Frame />);
    expect(screen.getByRole("main")).toHaveAttribute("tabindex", "-1");
  });
});

describe("folding", () => {
  it("leaves it to the stylesheet until somebody says something", () => {
    render(<Frame />);
    expect(foldedNow()).toBe("auto");
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(nav).toHaveClass("sm:w-60", "sm:max-lg:group-data-[nav-folded=auto]/shell:w-13", "sm:group-data-[nav-folded=true]/shell:w-13");
  });

  it("is open in a wide window and folded in a narrower one, and the button says what it will do", async () => {
    const change = vi.fn();
    render(<Frame onNavFoldedChange={change} />);
    expect(fold()).toBeInTheDocument();
    resize(1023);
    await userEvent.click(open());
    expect(foldedNow()).toBe("false");
    expect(change.mock.calls).toEqual([[false]]);
  });

  it("keeps what the person chose when the window changes", async () => {
    render(<Frame />);
    await userEvent.click(fold());
    expect(foldedNow()).toBe("true");
    resize(700);
    expect(foldedNow()).toBe("true");
    await userEvent.click(open());
    expect(foldedNow()).toBe("false");
    expect(fold()).toBeInTheDocument();
  });

  it("starts as defaultNavFolded says, whatever the width", () => {
    windowOf(800);
    render(<Frame defaultNavFolded={false} />);
    expect(foldedNow()).toBe("false");
    expect(fold()).toBeInTheDocument();
  });

  it("does nothing by itself when the app keeps the state, and the app may refuse", async () => {
    const change = vi.fn();
    const { rerender } = render(<Frame navFolded={false} onNavFoldedChange={change} />);
    await userEvent.click(fold());
    await userEvent.click(fold());
    expect(change.mock.calls).toEqual([[true], [true]]);
    expect(foldedNow()).toBe("false");
    rerender(<Frame navFolded onNavFoldedChange={change} />);
    expect(foldedNow()).toBe("true");
    expect(open()).toBeInTheDocument();
  });

  it("asks the app before its own state, and keeps nothing of what the app refused", async () => {
    const { rerender } = render(<Frame navFolded={false} />);
    await userEvent.click(fold());
    rerender(<Frame />);
    expect(foldedNow()).toBe("auto");
    await userEvent.click(fold());
    expect(foldedNow()).toBe("true");
    rerender(<Frame navFolded={false} />);
    expect(foldedNow()).toBe("false");
  });

  it("keeps the focus on the button, and works with the keyboard", async () => {
    render(<Frame />);
    const button = fold();
    button.focus();
    await userEvent.keyboard("{Enter}");
    expect(open()).toBe(button);
    expect(button).toHaveFocus();
    await userEvent.keyboard(" ");
    expect(foldedNow()).toBe("false");
  });

  it("does not make a place anew, so a place keeps the focus while the navigation folds", () => {
    const { rerender } = render(<Frame navFolded={false} />);
    const place = screen.getByRole("link", { name: "Files" });
    place.focus();
    rerender(<Frame navFolded />);
    expect(screen.getByRole("link", { name: "Files" })).toBe(place);
    expect(place).toHaveFocus();
  });

  it("speaks other words when the app gives them", async () => {
    render(<Frame skipLabel="Zum Inhalt" foldNavLabel="Einklappen" openNavLabel="Ausklappen" />);
    expect(screen.getByRole("link", { name: "Zum Inhalt" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Einklappen" }));
    expect(screen.getByRole("button", { name: "Ausklappen" })).toBeInTheDocument();
  });
});

describe("a folded place", () => {
  let take = () => {};
  beforeEach(() => {
    vi.useFakeTimers();
    take = givePopover();
  });
  afterEach(() => {
    act(() => void vi.runOnlyPendingTimers());
    vi.useRealTimers();
    take();
  });
  const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
  const place = () => screen.getByRole("link", { name: "Tasks 12" });
  /** jsdom counts no focus as the keyboard's by itself. */
  const byKeyboard = (el: HTMLElement) => {
    const matches = el.matches.bind(el);
    vi.spyOn(el, "matches").mockImplementation((selector) => selector === ":focus-visible" || matches(selector));
    act(() => el.focus());
  };

  it.each([
    [false, "Fold the navigation"],
    [true, "Open the navigation"],
  ])("has a button for all of them, with its words in a tooltip (folded: %s)", (navFolded, words) => {
    render(<Frame navFolded={navFolded} />);
    byKeyboard(screen.getByRole("button", { name: words }));
    expect(tips().map((el) => el.textContent)).toEqual([words]);
    expect(tips()[0]).toHaveAttribute("aria-hidden", "true");
  });

  it("keeps its name and its badge for a screen reader, though neither is seen", () => {
    render(<Frame navFolded />);
    for (const text of ["Tasks", "12", "Work", "Harbour"]) {
      expect(screen.getByText(text), text).toHaveClass("sm:group-data-[nav-folded=true]/shell:sr-only", "sm:max-lg:group-data-[nav-folded=auto]/shell:sr-only");
    }
    expect(place()).not.toHaveAttribute("aria-label");
    expect(screen.getByRole("group", { name: "Work" })).toContainElement(place());
  });

  it("shows its name and its badge in a tooltip, for the pointer and for the keyboard, and says them once", () => {
    render(<Frame navFolded />);
    fireEvent.pointerMove(place(), { pointerType: "mouse" });
    wait(300);
    expect(tips().map((el) => el.textContent)).toEqual(["Tasks12"]);
    expect(place()).not.toHaveAttribute("aria-describedby");
    expect(tips()[0]).toHaveAttribute("aria-hidden", "true");
    fireEvent.pointerLeave(place(), { pointerType: "mouse" });
    wait(500);
    expect(tips()).toHaveLength(0);
    byKeyboard(place());
    expect(tips()).toHaveLength(1);
  });

  it("has no tooltip while the navigation is open, nor on a phone, where the name is seen", () => {
    const { unmount } = render(<Frame navFolded={false} />);
    byKeyboard(place());
    fireEvent.pointerMove(place(), { pointerType: "mouse" });
    wait(500);
    expect(tips()).toHaveLength(0);
    unmount();
    windowOf(390);
    render(<Frame navFolded />);
    byKeyboard(place());
    wait(500);
    expect(tips()).toHaveLength(0);
  });

  it("loses its tooltip when the navigation opens under it, and does not get it back by itself", () => {
    const { rerender } = render(<Frame navFolded />);
    byKeyboard(place());
    expect(tips()).toHaveLength(1);
    rerender(<Frame navFolded={false} />);
    wait(500);
    expect(tips()).toHaveLength(0);
    rerender(<Frame navFolded />);
    wait(500);
    expect(tips()).toHaveLength(0);
  });

  it("keeps a description of the caller's", () => {
    render(
      <Frame navFolded>
        <ShellNavItem href="#tasks" aria-describedby="more">
          Tasks
        </ShellNavItem>
      </Frame>,
    );
    const link = screen.getByRole("link", { name: "Tasks" });
    byKeyboard(link);
    expect(link).toHaveAttribute("aria-describedby", "more");
  });

  it("shows the first letter when it has no icon, and does not say it", () => {
    render(
      <Frame navFolded>
        <ShellNavItem href="#tasks">Tasks</ShellNavItem>
        <ShellNavItem href="#odd">
          <b>Odd</b>
        </ShellNavItem>
      </Frame>,
    );
    const link = screen.getByRole("link", { name: "Tasks" });
    expect(within(link).getByText("T")).toHaveAttribute("aria-hidden", "true");
    expect(within(link).getByText("T")).toHaveClass("hidden", "sm:group-data-[nav-folded=true]/shell:block");
    expect(screen.getByRole("link", { name: "Odd" })).toHaveTextContent("·Odd");
  });
});

describe("a place", () => {
  it("says that it is the current one, and wears the accent without a role beside it", () => {
    render(<Frame />);
    const here = screen.getByRole("link", { name: "Files" });
    const other = screen.getByRole("link", { name: "Tasks 12" });
    expect(here).toHaveAttribute("aria-current", "page");
    expect(here).toHaveClass("bg-accent-bg", "text-accent-text", "font-medium");
    expect(here).not.toHaveClass("role-default");
    expect(other).not.toHaveAttribute("aria-current");
    expect(other).toHaveClass("role-default");
    expect(other).not.toHaveClass("text-accent-text");
  });

  it("is a medium control, and as tall as a large one on a phone", () => {
    render(<Frame />);
    expect(screen.getByRole("link", { name: "Files" })).toHaveClass("control-md", "max-sm:control-lg", "max-sm:min-h-12", "corner-sm", "focus-ring-inside");
  });

  it("squeezes nothing that is given as its icon, such as an avatar", () => {
    render(
      <Frame>
        <ShellNavItem href="#account" icon={<i data-testid="face" />}>
          Mara Lindholm
        </ShellNavItem>
      </Frame>,
    );
    expect(screen.getByTestId("face").parentElement).toHaveClass("size-4", "*:shrink-0");
  });

  it("shows a badge of nought, and no room for one that is not there", () => {
    render(
      <Frame>
        <ShellNavItem href="#a" badge={0}>
          Alarms
        </ShellNavItem>
        <ShellNavItem href="#b" badge={undefined}>
          Boats
        </ShellNavItem>
      </Frame>,
    );
    expect(screen.getByRole("link", { name: "Alarms 0" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Boats" }).textContent).toBe("BBoats");
  });

  it("puts its look on the client's own link, once, with the ref and the handlers of both", () => {
    const ours = React.createRef<HTMLAnchorElement>();
    const theirs = React.createRef<HTMLAnchorElement>();
    const heard: string[] = [];
    const RouterLink = React.forwardRef<HTMLAnchorElement, React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }>(({ to, ...props }, ref) => <a ref={ref} href={`#/${to}`} {...props} />);
    render(
      <Frame>
        <ShellNavItem asChild ref={ours} icon={<svg data-testid="icon" />} badge="3" current onClick={() => heard.push("ours")}>
          <RouterLink to="tasks" ref={theirs} className="mine" onClick={() => heard.push("theirs")}>
            Tasks
          </RouterLink>
        </ShellNavItem>
      </Frame>,
    );
    const link = screen.getByRole("link", { name: "Tasks 3" });
    expect(link).toHaveAttribute("href", "#/tasks");
    expect(link).toHaveAttribute("aria-current", "page");
    expect(link).toHaveClass("mine", "bg-accent-bg");
    expect(link).toContainElement(screen.getByTestId("icon"));
    expect(link.querySelector("a")).toBeNull();
    expect(ours.current).toBe(link);
    expect(theirs.current).toBe(link);
    fireEvent.click(link);
    expect(heard).toEqual(["theirs", "ours"]);
  });

  it("can be a button that opens the account's menu", () => {
    render(
      <Frame>
        <ShellNavFooter>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <ShellNavItem asChild icon={<svg />}>
                <button type="button">Mara Lindholm</button>
              </ShellNavItem>
            </DropdownMenuTrigger>
          </DropdownMenu>
        </ShellNavFooter>
      </Frame>,
    );
    const button = screen.getByRole("button", { name: "Mara Lindholm" });
    expect(button).toHaveAttribute("aria-haspopup", "menu");
    expect(button).toHaveAttribute("data-8gn1-shell-nav-item", "");
  });
});

describe("the brand", () => {
  const brand = (props: Partial<React.ComponentProps<typeof ShellBrand>>) => {
    render(
      <TooltipProvider>
        <Shell>
          <ShellBrand name="Harbour" {...props} />
        </Shell>
      </TooltipProvider>,
    );
    return document.querySelector<HTMLElement>("[data-8gn1-shell-brand]")!;
  };

  it("is a link only when it goes somewhere", () => {
    expect(brand({}).tagName).toBe("DIV");
  });

  it("is named once, by the product's name, with a picture from an address", () => {
    const el = brand({ href: "#home", logo: "/mark.svg" });
    expect(screen.getByRole("link", { name: "Harbour" })).toBe(el);
    expect(el.querySelector("img")).toHaveAttribute("src", "/mark.svg");
    expect(el.querySelector("img")).toHaveAttribute("alt", "");
  });

  it("takes an element as its mark", () => {
    expect(brand({ logo: <svg data-testid="mark" /> })).toContainElement(screen.getByTestId("mark"));
    expect(screen.queryByText("H")).toBeNull();
  });

  it("shows the first letter when it has no mark, and does not say it", () => {
    brand({});
    expect(screen.getByText("H").closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it("dresses the client's own link, which has no words of its own", () => {
    brand({ asChild: true, logo: "/mark.svg", children: <a href="#/home" /> });
    expect(screen.getByRole("link", { name: "Harbour" })).toHaveAttribute("href", "#/home");
  });
});

describe("drawn on a server", () => {
  it.each([500, 800, 1280])("is the same page for a window of %i, and nothing changes when it wakes up", async (width) => {
    const media = window.matchMedia;
    window.matchMedia = undefined as never;
    // React 18 takes a page in a test for a browser, and warns about it. shell.server.test.tsx asks a real server.
    const said = vi.spyOn(console, "error").mockImplementation(() => {});
    const html = renderToString(<Frame />);
    said.mockClear();
    window.matchMedia = media;
    expect(html).toContain('data-nav-folded="auto"');
    windowOf(width);
    const page = document.createElement("div");
    page.innerHTML = html;
    document.body.append(page);
    /** What decides the layout: the elements and their classes. */
    const drawn = () => [...page.querySelectorAll("*")].map((el) => `${el.tagName} ${el.getAttribute("class")} ${el.getAttribute("data-nav-folded")}`).join("\n");
    const before = drawn();
    const root = await act(async () => hydrateRoot(page, <Frame />));
    expect(drawn()).toBe(before);
    expect(said).not.toHaveBeenCalled();
    act(() => root.unmount());
    page.remove();
  });
});

describe("a frame without a navigation", () => {
  const NO_NAV = "[[data-8gn1-shell]:not(:has([data-8gn1-shell-nav]))_&]:";
  /** In a part of its own, as in an app: the frame cannot know it from its children. */
  const Own = () => (
    <ShellNav label="Main">
      <ShellNavItem href="#a">Berths</ShellNavItem>
    </ShellNav>
  );
  const name = (words: string, href?: string) => (
    <Breadcrumb key={words} href={href}>
      {words}
    </Breadcrumb>
  );
  const title = (
    <Breadcrumb key="title" current>
      New berth
    </Breadcrumb>
  );
  const Bare = ({ nav, brand = "Harbour", trail = [name("North harbour", "#north"), name("Berths", "#berths"), title] }: { nav?: React.ReactNode; brand?: string; trail?: React.ReactNode }) => (
    <TooltipProvider>
      <Shell data-testid="shell">
        {nav}
        <ShellBar>
          <ShellBrand name={brand} href="#home" />
          <Breadcrumbs>{trail}</Breadcrumbs>
          <ShellActions data-testid="actions">Actions</ShellActions>
        </ShellBar>
        <ShellMain>Page</ShellMain>
      </Shell>
    </TooltipProvider>
  );
  /** The variants of `:has()` in the classes of the frame, as the selectors that they are. */
  const asked = () =>
    new Set([...shell().querySelectorAll("*")].flatMap((el) => [...el.classList].flatMap((one) => /\[\[data-8gn1-shell\]:(?:not\(:)?has\((\[.+?\])\)/.exec(one)?.[1] ?? [])));

  it("asks for the navigation with the long form of the class, never with `group-has-…/shell`", () => {
    // Firefox and WebKit do not draw the short form again when the navigation is added later, and jsdom cannot tell:
    // a phone has no menu button then.
    for (const nav of [true, false]) {
      const { unmount } = render(<Bare nav={nav && <Own />} />);
      expect(asked()).toEqual(new Set(["[data-8gn1-shell-nav]"]));
      expect(document.body.innerHTML).not.toMatch(/group-(not-)?has-[^ "]*\/shell/);
      unmount();
    }
  });

  it("says so", () => {
    render(<Bare />);
    expect(shell()).toHaveAttribute("data-8gn1-shell", "nav=none");
  });

  it("notices a navigation in a part of the app's own, and one that comes and goes", () => {
    const { rerender } = render(<Bare nav={<Own />} />);
    for (const nav of [true, false, true]) {
      rerender(<Bare nav={nav && <Own />} />);
      expect(shell()).toHaveAttribute("data-8gn1-shell", nav ? "nav=side" : "nav=none");
    }
  });

  it.each<[string, React.ReactNode]>([
    ["alone", <Own key="nav" />],
    ["with a density of its own", <Density key="nav" value="compact"><Own /></Density>],
    ["in two elements", <div key="nav"><div><Own /></div></div>],
  ])("is not one with a navigation %s: the stylesheet and the attribute see it", (_, nav) => {
    render(<Bare nav={nav} />);
    expect(shell()).toHaveAttribute("data-8gn1-shell", "nav=side");
    const selectors = [...asked()];
    expect(selectors.length).toBeGreaterThan(0);
    for (const one of selectors) expect(shell().matches(`:has(${one})`), one).toBe(true);
  });

  // The narrow ones: the frame learns the width when it wakes up, and must not draw anew what still waits for its code.
  it.each([1280, 800, 390])("is not one while the code of a navigation that a server drew is still on its way, %i pixels wide", async (width) => {
    windowOf(width);
    const said = vi.spyOn(console, "error").mockImplementation(() => {});
    let come: (part: { default: typeof Own }) => void = () => {};
    const later = new Promise<{ default: typeof Own }>((done) => (come = done));
    const Late = React.lazy(() => later);
    const inTime = { default: Own };
    // On the server the code is there at once.
    const Ready = React.lazy(() => ({ then: (done: (part: typeof inTime) => void) => done(inTime) }) as unknown as Promise<typeof inTime>);
    const page = document.createElement("div");
    page.innerHTML = renderToString(<Bare nav={<React.Suspense fallback={null}><Ready /></React.Suspense>} />);
    document.body.append(page);
    onTestFinished(() => page.remove());
    said.mockClear();
    const drawn = () => [...page.querySelectorAll("[data-testid=shell], [data-testid=shell] *")].map((el) => [el.tagName, el.getAttribute("class"), el.getAttribute("data-8gn1-shell"), el.getAttribute("data-nav-folded")].join(" "));
    const before = drawn();
    const nav = page.querySelector("[data-8gn1-shell-nav]");
    expect(before.join()).toContain("nav=side");
    const root = await act(async () => hydrateRoot(page, <Bare nav={<React.Suspense fallback={null}><Late /></React.Suspense>} />));
    expect(drawn()).toEqual(before);
    expect(page.querySelector("[data-8gn1-shell-nav]")).toBe(nav);
    await act(async () => come(inTime));
    expect(drawn()).toEqual(before);
    expect(page.querySelector("[data-8gn1-shell-nav]")).toBe(nav);
    expect(said).not.toHaveBeenCalled();
    act(() => root.unmount());
  });

  it("is seen by the stylesheet too, before any code has run", () => {
    render(<Frame />);
    expect(fold()).toHaveClass("hidden", "sm:[[data-8gn1-shell]:has([data-8gn1-shell-nav])_&]:inline-flex");
    expect(fold()).not.toHaveClass("inline-flex");
    expect(screen.getByRole("banner")).toHaveClass("px-4", "[[data-8gn1-shell]:has([data-8gn1-shell-nav])_&]:ps-2");
  });

  it("wakes up from a server without a change that can be seen", async () => {
    const said = vi.spyOn(console, "error").mockImplementation(() => {});
    const page = document.createElement("div");
    page.innerHTML = renderToString(<Bare />);
    said.mockClear(); // React 18 speaks of layout effects, because there is a window here.
    document.body.append(page);
    const drawn = () => [...page.querySelectorAll("*")].map((el) => `${el.tagName} ${el.getAttribute("class")} ${el.getAttribute("data-nav-folded")}`).join("\n");
    const before = drawn();
    const root = await act(async () => hydrateRoot(page, <Bare />));
    expect(drawn()).toBe(before);
    expect(said).not.toHaveBeenCalled();
    act(() => root.unmount());
    page.remove();
  });

  it("names the product in the bar, where nothing folds its name away", () => {
    render(<Bare />);
    const brand = screen.getByRole("link", { name: "Harbour" });
    expect(brand).toHaveClass("focus-ring");
    expect(brand).not.toHaveClass("bg-sidebar");
    expect(within(brand).getByText("Harbour").className).not.toContain("sr-only");
  });

  it("lets a long product name give way at a desk, down to its mark, before the trail and the actions do", () => {
    render(<Bare brand="The Harbour Authority of the Northern Isles and Skerries" />);
    const brand = document.querySelector("[data-8gn1-shell-brand]")!;
    expect(brand).toHaveClass("min-w-6", "sm:max-w-2/5");
    expect(brand.className).not.toContain("shrink-0");
    expect(brand.lastElementChild).toHaveClass("truncate");
    // The trail starts from the leasts of its two names, and neither gets less: the step back is never without a width.
    expect(screen.getByRole("navigation")).toHaveClass(`sm:${NO_NAV}basis-38`, `sm:${NO_NAV}shrink-0`, `sm:${NO_NAV}max-w-max`);
    expect(screen.getByTestId("actions")).toHaveClass("sm:shrink-0");
  });

  it("draws the line after the product as a border, which forced colours keep, and gives the link a finger's height", () => {
    render(<Bare />);
    const brand = screen.getByRole("link", { name: "Harbour" });
    expect(brand).toHaveClass("after:border-s", "after:border-border-strong", "max-sm:-my-2.5", "max-sm:py-2.5");
    expect(brand.className).not.toContain("after:bg-");
  });

  it("keeps the product and the step back in one row on a phone, writes the title out, and puts the actions under them", () => {
    render(<Bare />);
    expect(screen.getByRole("link", { name: "Harbour" })).toHaveClass("max-sm:max-w-3/5", "max-sm:self-start");
    expect(screen.getByRole("navigation")).toHaveClass("min-w-0", `${NO_NAV}grow`, "max-sm:grow", "max-sm:basis-24");
    expect(screen.getByRole("heading", { level: 1 })).toHaveClass("truncate", "max-sm:whitespace-normal", "max-sm:wrap-anywhere");
    expect(screen.getByTestId("actions")).toHaveClass(`max-sm:${NO_NAV}basis-full`, `max-sm:${NO_NAV}justify-end`);
  });

  /** Two names in parts of the app's own. */
  const OwnLink = () => name("Moorings", "#own");
  const OwnTitle = () => title;

  /** What the short trail shows, read from the classes that decide it. */
  const short = () => {
    const shown = [...document.querySelectorAll('nav[aria-label="Breadcrumb"] > ol > li')].filter((li) => !li.classList.contains(`${NO_NAV}hidden`));
    for (const li of shown) for (const svg of li.querySelectorAll(":scope > svg")) expect(svg).toHaveClass(`${NO_NAV}hidden`);
    return shown.map((li) => `${li.querySelector("[data-8gn1-back]") ? "<- " : ""}${li.textContent}`);
  };

  it.each<[string, React.ReactNode, string[]]>([
    ["the parent", [name("Harbour", "#a"), name("Berths", "#b"), title], ["<- Berths", "New berth"]],
    ["the parent of a long trail", [...[..."ABCDE"].map((one) => name(one, "#a")), title], ["<- E", "New berth"]],
    ["the nearest page, when the parent is none", [name("Harbour", "#a"), name("Berths"), title], ["<- Harbour", "New berth"]],
    ["the nearest page of a long trail, also when it waits behind the dots", [...[..."ABC"].map((one) => name(one, "#a")), name("D"), title], ["<- C", "New berth"]],
    ["a part of the app's own", [name("Harbour", "#a"), <OwnLink key="own" />, title], ["<- Moorings", "New berth"]],
    ["a part of the app's own that waits behind the dots", [name("A", "#a"), <OwnLink key="own" />, name("C"), name("D"), title], ["<- Moorings", "New berth"]],
    ["the parent, when the title is a part of the app's own", [name("Harbour", "#a"), <OwnTitle key="own" />], ["<- Harbour", "New berth"]],
    ["nothing, when no name leads anywhere", [name("Harbour"), title], ["New berth"]],
    ["nothing, from a page at the top", title, ["New berth"]],
  ])("steps back to %s", (_, trail, shown) => {
    render(<Bare trail={trail} />);
    expect(short()).toEqual(shown);
  });

  it("draws the arrow inside the link, also inside your own, and says only the name", () => {
    render(
      <Bare
        trail={[
          <Breadcrumb key="own" asChild>
            <a href="#berths" data-testid="own">
              Berths
            </a>
          </Breadcrumb>,
          title,
        ]}
      />,
    );
    const own = screen.getByRole("link", { name: "Berths" });
    expect(own).toBe(screen.getByTestId("own"));
    const arrow = own.querySelector("[data-8gn1-back]");
    expect(arrow).toHaveAttribute("aria-hidden", "true");
    expect(arrow).toHaveClass("hidden", `${NO_NAV}inline-block`);
  });

  it("points back as the page is written, also when the name is written the other way", () => {
    render(<Bare />);
    const arrow = screen.getByRole("link", { name: "Berths" }).querySelector("[data-8gn1-back]")!;
    expect(arrow).toHaveClass("mirrored");
    // The link takes its direction from its own words, so it must not decide.
    expect(arrow.closest("a")).toHaveAttribute("dir", "auto");
    expect(arrow.closest("li")).not.toHaveAttribute("dir");
    expect(arrow.closest("a")!.firstChild).toBe(arrow);
  });

  it("has a copy of the step back in the row only when it waits behind the dots, and only for the short trail", () => {
    const { unmount } = render(<Bare />);
    expect(document.querySelectorAll('nav[aria-label="Breadcrumb"] > ol > li')).toHaveLength(3);
    unmount();
    render(<Bare trail={[...[..."ABC"].map((one) => name(one, "#a")), name("D"), title]} />);
    const places = [...document.querySelectorAll('nav[aria-label="Breadcrumb"] > ol > li')];
    expect(places.map((li) => li.textContent)).toEqual(["C", "A", "", "D", "New berth"]);
    expect(places[0]).toHaveClass("hidden", "max-sm:flex", `${NO_NAV}flex`);
  });

  it("changes nothing for a trail in the page", () => {
    render(
      <TooltipProvider>
        <Breadcrumbs>
          {name("Berths", "#b")}
          {title}
        </Breadcrumbs>
      </TooltipProvider>,
    );
    expect(document.querySelector("[data-8gn1-back]")).toBeNull();
    expect(document.body.innerHTML).not.toMatch(/\/shell:|\[data-8gn1-shell\]/);
  });
});

describe("the trail in the bar", () => {
  const PLACES = ["Harbour", "Projects", "North basin", "Quay repairs", "Surveys", "March"];
  const trail = (names: string[]) =>
    names.map((name, i) => (
      <Breadcrumb key={name} {...(i === names.length - 1 ? { current: true } : { href: `#${i}` })}>
        {name}
      </Breadcrumb>
    ));
  const headings = () => screen.getAllByRole("heading", { hidden: true }).map((el) => `${el.tagName} ${el.textContent}`);
  let take = () => {};
  beforeEach(() => void (take = givePopover()));
  afterEach(() => take());

  it.each([1, 3, 6])("of %i names has one heading of level 1, the last name, in the look of a title", (count) => {
    const names = PLACES.slice(-count);
    render(<Frame trail={trail(names)} />);
    expect(headings()).toEqual(["H1 March"]);
    const title = screen.getByRole("heading", { level: 1 });
    expect(screen.getByRole("banner")).toContainElement(title);
    expect(title).toHaveClass("text-title", "role-strong", "truncate");
    expect(title).not.toHaveClass("role-default");
    expect(title).toHaveAttribute("aria-current", "page");
    expect(title).toHaveAttribute("data-8gn1-breadcrumb", "");
    for (const link of within(screen.getByRole("navigation", { name: "Breadcrumb" })).queryAllByRole("link")) expect(link).toHaveClass("role-subtle");
  });

  it("makes no heading of the names behind the dots, also of one that is marked by mistake", async () => {
    const names = trail(PLACES);
    names[2] = <Breadcrumb key="wrong" current>North basin</Breadcrumb>;
    render(<Frame trail={names} />);
    await userEvent.click(screen.getByRole("button", { name: "More places" }));
    const panel = screen.getByRole("dialog", { name: "More places", hidden: true });
    expect(within(panel).getAllByRole("listitem", { hidden: true }).map((li) => li.textContent)).toEqual(["Projects", "North basin", "Quay repairs"]);
    expect(within(panel).getByText("North basin").tagName).toBe("SPAN");
    expect(headings()).toEqual(["H1 March"]);
  });

  it("makes no heading of a name before the last", () => {
    render(
      <Frame
        trail={[
          <Breadcrumb key="a" current>
            Projects
          </Breadcrumb>,
          ...trail(["March"]),
        ]}
      />,
    );
    expect(headings()).toEqual(["H1 March"]);
    expect(screen.getByText("Projects")).toHaveClass("role-default");
  });

  it("makes no heading of a last name that is not marked as this page", () => {
    render(<Frame trail={<Breadcrumb href="#march">March</Breadcrumb>} />);
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.getByRole("link", { name: "March" })).not.toHaveClass("text-title");
  });

  it("of your own link takes the words alone, and gives you the heading", () => {
    const ref = React.createRef<HTMLElement>();
    render(
      <Frame
        trail={
          <Breadcrumb current asChild ref={ref}>
            <a href="#march">March</a>
          </Breadcrumb>
        }
      />,
    );
    expect(headings()).toEqual(["H1 March"]);
    expect(ref.current).toBe(screen.getByRole("heading", { level: 1 }));
    expect(ref.current?.querySelector("a")).toBeNull();
  });

  it("is plain text everywhere else: in the page, among the actions, and with no shell", () => {
    const one = (words: string) => (
      <Breadcrumbs>
        <Breadcrumb current>{words}</Breadcrumb>
      </Breadcrumbs>
    );
    render(
      <TooltipProvider>
        <Shell>
          <ShellNav label="Main">{one("In the navigation")}</ShellNav>
          <ShellBar>
            {one("In the bar")}
            <ShellActions>{one("Among the actions")}</ShellActions>
          </ShellBar>
          <ShellMain>{one("In the page")}</ShellMain>
        </Shell>
        {one("With no shell")}
      </TooltipProvider>,
    );
    expect(headings()).toEqual(["H1 In the bar"]);
    for (const words of ["In the navigation", "Among the actions", "In the page", "With no shell"]) {
      expect(screen.getByText(words).tagName).toBe("SPAN");
      expect(screen.getByText(words)).toHaveClass("role-default");
      expect(screen.getByText(words)).not.toHaveClass("text-title");
    }
  });
});

describe("the splash", () => {
  it("shows the mark in the middle of the window, and says that the app is loading", () => {
    render(<ShellSplash logoSrc="/mark.svg" label="Harbour" />);
    const splash = screen.getByRole("status", { name: "Harbour loading" });
    expect(splash).toHaveAttribute("data-8gn1-shell-splash", "");
    expect(splash).toHaveClass("grid", "min-h-dvh", "place-items-center", "bg-background");
    const mark = screen.getByRole("img", { name: "Harbour" });
    expect(mark).toHaveAttribute("src", "/mark.svg");
    expect(mark).toHaveClass("animate-splash-pulse");
    expect(splash).toHaveTextContent("");
  });

  it("keeps the caller's attributes, classes and ref, and says other words in another language", () => {
    const ref = React.createRef<HTMLDivElement>();
    render(<ShellSplash ref={ref} logoSrc="/mark.svg" label="Harbour" id="start" className="min-h-64" aria-label="Harbour wird geladen" />);
    expect(ref.current).toBe(screen.getByRole("status", { name: "Harbour wird geladen" }));
    expect(ref.current).toHaveAttribute("id", "start");
    expect(ref.current).toHaveClass("min-h-64");
    expect(ref.current).not.toHaveClass("min-h-dvh");
  });

  it("stands without a Shell and without a TooltipProvider, also on a page from a server", () => {
    expect(renderToString(<ShellSplash logoSrc="/mark.svg" label="Harbour" />)).toContain('aria-label="Harbour loading"');
  });
});

/** The browser's `showModal()`, and its `close()`, which tells of it a moment later. */
function giveDialog() {
  onTestFinished(giveShowModal());
  const proto = HTMLDialogElement.prototype as unknown as Record<string, unknown>;
  const shut = proto.close;
  proto.close = function (this: HTMLDialogElement) {
    if (!this.open) return;
    this.open = false;
    setTimeout(() => act(() => void this.dispatchEvent(new Event("close"))));
  };
  onTestFinished(() => void (proto.close = shut));
  return vi.spyOn(HTMLDialogElement.prototype, "showModal");
}
const drawer = () => document.querySelector<HTMLDialogElement>("[data-8gn1-shell-drawer]")!;

it("hears a press that a test tells the document itself, and does not throw", () => {
  const faults: string[] = [];
  const hear = (event: ErrorEvent) => (event.preventDefault(), void faults.push(event.message));
  window.addEventListener("error", hear);
  onTestFinished(() => window.removeEventListener("error", hear));
  render(<Frame />);
  fireEvent.click(document);
  expect(faults).toEqual([]);
});
const menuButton = () => shell().querySelector<HTMLElement>("[data-8gn1-shell-bar] > [aria-haspopup=dialog]")!;
/** What the stylesheet does on a phone. Without it the phone's own buttons are hidden, and a hidden one takes no focus. */
function phone() {
  windowOf(390);
  const rules = document.head.appendChild(document.createElement("style"));
  rules.textContent = '[class*="max-sm:"][class*="inline-flex!"] { display: inline-flex !important }';
  onTestFinished(() => rules.remove());
}
const later = () => act(() => new Promise((ok) => setTimeout(ok, 5)));
/** A press, with its place: the panel of the drawer is 288 wide here. */
const press = (el: Element, type: string, x: number, y = 400) => fireEvent(el, new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, detail: 1 }));
const tap = (el: Element, x: number, y?: number) => ["pointerdown", "pointerup", "click"].forEach((type) => press(el, type, x, y));
/** Beside the panel, each time at another place: a second tap at the same one counts for nothing. */
let far = 300;
const tapBeside = () => tap(drawer(), (far += 30));
const giveWidth = () =>
  [drawer(), drawer().firstElementChild!].forEach((el, i) => {
    el.getBoundingClientRect = () => new DOMRect(0, 0, [390, 288][i], 844);
  });

describe.each([
  ["a browser with the feature", true],
  ["a browser without it", false],
])("the drawer on a phone, in %s", (_, modal) => {
  let showModal: ReturnType<typeof giveDialog> | undefined;
  beforeEach(() => {
    showModal = modal ? giveDialog() : undefined;
    phone();
  });
  const openIt = () => {
    fireEvent.click(menuButton());
    expect(drawer().open).toBe(true);
  };
  const expectClosed = async () => {
    expect(drawer().open).toBe(false);
    expect(menuButton()).toHaveFocus();
    expect(menuButton()).toHaveAttribute("aria-expanded", "false");
    await later();
    expect(drawer().open).toBe(false);
    expect(menuButton()).toHaveFocus();
  };

  it("opens by the menu button, as a dialog with the navigation's name, and takes the focus", () => {
    render(<Frame />);
    expect(menuButton()).toHaveAttribute("aria-label", "Open the navigation");
    expect(menuButton()).toHaveAttribute("aria-expanded", "false");
    expect(drawer()).toHaveAttribute("role", "presentation");
    expect(drawer()).not.toHaveAttribute("aria-label");
    openIt();
    if (modal) expect(showModal).toHaveBeenCalledOnce();
    expect(menuButton()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("dialog", { name: "Main" })).toBe(drawer());
    expect(drawer()).toContainElement(screen.getByRole("navigation", { name: "Main" }));
    expect(drawer().firstElementChild).toHaveFocus();
  });

  it("closes with its close button, and the focus goes back to the menu button", async () => {
    render(<Frame closeNavLabel="Schließen" />);
    openIt();
    fireEvent.click(within(drawer()).getByLabelText("Schließen"));
    await expectClosed();
  });

  it("closes on Escape, as often as it is opened", async () => {
    render(<Frame />);
    for (let i = 0; i < 2; i++) {
      openIt();
      if (modal) {
        const cancel = new Event("cancel", { cancelable: true });
        act(() => void drawer().dispatchEvent(cancel));
        expect(cancel.defaultPrevented).toBe(true);
      } else fireEvent.keyDown(document.activeElement!, { key: "Escape" });
      await expectClosed();
    }
  });

  it("closes on a press beside it, and not on one that starts or ends inside", async () => {
    render(<Frame />);
    openIt();
    giveWidth();
    const inside = screen.getByText("Work");
    for (const [from, to] of [[100, 340], [340, 100], [100, 100]]) {
      press(from! < 288 ? inside : drawer(), "pointerdown", from!);
      press(to! < 288 ? inside : drawer(), "pointerup", to!);
      press(from === to ? inside : drawer(), "click", to!);
      expect(drawer().open).toBe(true);
    }
    tapBeside();
    await expectClosed();
  });

  it("closes when a place is chosen: a link, the brand, a button as a place, an entry of a menu", async () => {
    render(
      <Frame>
        <ShellNavItem href="#tasks">Tasks</ShellNavItem>
        <ShellNavItem asChild>
          <button type="button">Settings</button>
        </ShellNavItem>
        <button type="button" role="menuitem">
          Sign out
        </button>
      </Frame>,
    );
    for (const words of ["Tasks", "Harbour", "Settings", "Sign out"]) {
      openIt();
      fireEvent.click(within(drawer()).getByText(words));
      await expectClosed();
    }
  });

  it("stays open for what is no choice: words, a button for a menu, an entry that is off, a link for a new tab", () => {
    render(
      <Frame>
        <ShellNavItem href="#tasks">Tasks</ShellNavItem>
        <ShellNavItem asChild>
          <button type="button" aria-haspopup="menu">
            Account
          </button>
        </ShellNavItem>
        <span role="menuitem" aria-disabled="true">
          Off
        </span>
        <p>Words</p>
      </Frame>,
    );
    openIt();
    for (const words of ["Words", "Account", "Off"]) fireEvent.click(within(drawer()).getByText(words));
    for (const key of ["ctrlKey", "metaKey", "shiftKey", "altKey"]) fireEvent.click(within(drawer()).getByText("Tasks"), { [key]: true });
    expect(drawer().open).toBe(true);
  });

  it("leaves the focus where the app puts it when a place is chosen", async () => {
    render(
      <Frame>
        <ShellNavItem href="#tasks" onClick={() => setTimeout(() => screen.getByRole("main").focus())}>
          Tasks
        </ShellNavItem>
      </Frame>,
    );
    openIt();
    fireEvent.click(within(drawer()).getByText("Tasks"));
    await later();
    expect(screen.getByRole("main")).toHaveFocus();
  });

  it("holds the page behind it still while it is open, and gives back what the app had", async () => {
    document.documentElement.style.overflow = "clip";
    onTestFinished(() => void (document.documentElement.style.overflow = ""));
    const { unmount } = render(<Frame />);
    openIt();
    expect(document.documentElement.style.overflow).toBe("hidden");
    fireEvent.click(within(drawer()).getByLabelText("Close the navigation"));
    expect(document.documentElement.style.overflow).toBe("clip");
    openIt();
    unmount();
    expect(document.documentElement.style.overflow).toBe("clip");
  });

  it("brings the place where the person is into sight", () => {
    const seen: Element[] = [];
    const proto = Element.prototype as unknown as Record<string, unknown>;
    // In the middle: the mark and the account lie over the two ends, and how tall they are is not known yet.
    proto.scrollIntoView = function (this: Element, how: ScrollIntoViewOptions) {
      expect(how).toEqual({ block: "center" });
      seen.push(this);
    };
    onTestFinished(() => void delete proto.scrollIntoView);
    render(<Frame />);
    openIt();
    expect(seen).toEqual([within(drawer()).getByText("Files").closest("a")]);
  });

  it("closes when the window becomes wide", () => {
    render(<Frame />);
    openIt();
    resize(1280);
    expect(drawer().open).toBe(false);
    expect(drawer()).toHaveAttribute("role", "presentation");
  });
});

describe("the drawer and what lies around it", () => {
  const frame = () => [document.documentElement.style.overflow, document.body.style.overflow].join("");
  const beneath = async (width = 390) => {
    resize(width);
    await later();
  };
  beforeEach(() => {
    giveDialog();
    phone();
  });

  const WithDialog = ({ children, ...props }: { children: React.ReactElement } & Partial<React.ComponentProps<typeof Dialog>>) => (
    <Frame>
      <Dialog {...props}>
        <DialogTrigger asChild>{children}</DialogTrigger>
        <DialogContent>
          <DialogTitle>Settings of the harbour</DialogTitle>
          <button type="button">Save</button>
        </DialogContent>
      </Dialog>
    </Frame>
  );

  it("makes way for a dialog that a place opens, and the focus comes back to the menu button", async () => {
    render(
      <WithDialog>
        <ShellNavItem asChild>
          <button type="button">Settings</button>
        </ShellNavItem>
      </WithDialog>,
    );
    fireEvent.click(menuButton());
    fireEvent.click(screen.getByText("Settings"));
    expect(drawer().open).toBe(false);
    expect(screen.getByText("Save")).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await later();
    expect(screen.queryByText("Save")).toBeNull();
    expect(frame()).toBe("");
  });

  it("stays behind a dialog that a plain button opens, and closes after it", async () => {
    render(
      <WithDialog>
        <Button>Invite</Button>
      </WithDialog>,
    );
    fireEvent.click(menuButton());
    fireEvent.click(screen.getByText("Invite"));
    expect(drawer().open).toBe(true);
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await later();
    expect(screen.queryByText("Save")).toBeNull();
    expect(drawer().open).toBe(true);
    expect(screen.getByText("Invite")).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(drawer().open).toBe(false);
    expect(frame()).toBe("");
  });

  it("lets the page scroll again when it closed under a dialog, because the phone was turned", async () => {
    render(
      <WithDialog>
        <Button>Invite</Button>
      </WithDialog>,
    );
    fireEvent.click(menuButton());
    fireEvent.click(screen.getByText("Invite"));
    await beneath(1280);
    expect(drawer().open).toBe(false);
    expect(screen.getByRole("dialog")).toContainElement(document.activeElement as HTMLElement);
    expect(frame()).not.toBe("");
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await later();
    await beneath();
    expect(frame()).toBe("");
    fireEvent.click(menuButton());
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(frame()).toBe("");
  });

  it("is not taken for a choice when a place opens a menu or a panel", () => {
    render(
      <Frame>
        {(["menu", "listbox"] as const).map((kind) => (
          <ShellNavItem key={kind} asChild>
            <button type="button" aria-haspopup={kind}>
              {kind}
            </button>
          </ShellNavItem>
        ))}
        <ShellNavItem asChild>
          <button type="button" aria-haspopup="dialog" data-8gn1-popover-trigger="">
            panel
          </button>
        </ShellNavItem>
      </Frame>,
    );
    fireEvent.click(menuButton());
    for (const words of ["menu", "listbox", "panel"]) fireEvent.click(screen.getByText(words));
    expect(drawer().open).toBe(true);
  });

  it("takes a double tap for one, on the menu button and on a place", async () => {
    const [brand, below] = [vi.fn((event: Event) => event.preventDefault()), vi.fn()];
    render(<Frame trail={<Breadcrumb current>Below</Breadcrumb>} />);
    screen.getByText("Harbour").closest("a")!.addEventListener("click", brand);
    screen.getByText("Below", { selector: "h1, h1 *" }).addEventListener("click", below);
    tap(menuButton(), 30, 24);
    // The same finger, a moment later: the brand has come to lie there.
    tap(screen.getByText("Harbour"), 33, 26);
    expect(brand).not.toHaveBeenCalled();
    expect(drawer().open).toBe(true);
    tap(screen.getByText("Tasks"), 60, 200);
    expect(drawer().open).toBe(false);
    tap(screen.getByText("Below", { selector: "h1, h1 *" }), 61, 203);
    expect(below).not.toHaveBeenCalled();
    // Another place is another press.
    tap(screen.getByText("Below", { selector: "h1, h1 *" }), 61, 260);
    expect(below).toHaveBeenCalledOnce();
    await act(() => new Promise((ok) => setTimeout(ok, 420)));
    tap(screen.getByText("Below", { selector: "h1, h1 *" }), 61, 203);
    expect(below).toHaveBeenCalledTimes(2);
    // Beside the drawer too.
    fireEvent.click(menuButton());
    giveWidth();
    tap(drawer(), 350, 500);
    expect(drawer().open).toBe(false);
    tap(screen.getByText("Below", { selector: "h1, h1 *" }), 352, 501);
    expect(below).toHaveBeenCalledTimes(2);
  });

  it("does not let the second tap move the focus either", async () => {
    render(<Frame />);
    const page = screen.getByRole("main");
    fireEvent.click(menuButton());
    tap(screen.getByText("Tasks"), 60, 200);
    // `false`: it was prevented, and a browser gives no focus then.
    expect(press(page, "mousedown", 62, 201)).toBe(false);
    expect(press(page, "mousedown", 62, 300)).toBe(true);
    await act(() => new Promise((ok) => setTimeout(ok, 420)));
    expect(press(page, "mousedown", 62, 201)).toBe(true);
  });

  it("does not take two presses of a key, or of a program, for a double tap", () => {
    const brand = vi.fn((event: Event) => event.preventDefault());
    render(<Frame />);
    screen.getByText("Harbour").closest("a")!.addEventListener("click", brand);
    fireEvent.click(menuButton(), { detail: 0, clientX: 30, clientY: 24 });
    fireEvent.click(screen.getByText("Harbour"), { detail: 0, clientX: 30, clientY: 24 });
    fireEvent.click(menuButton(), { detail: 1 });
    fireEvent.click(screen.getByText("Harbour"), { detail: 1 });
    expect(brand).toHaveBeenCalledTimes(2);
  });

  it("keeps the focus with the person when the window becomes wide and narrow again", () => {
    render(<Frame />);
    const fold = shell().querySelector<HTMLElement>("[data-8gn1-shell-bar] > button:not([aria-haspopup])")!;
    menuButton().focus();
    resize(1280);
    expect(fold).toHaveFocus();
    resize(390);
    expect(menuButton()).toHaveFocus();
    fireEvent.click(menuButton());
    resize(1280);
    expect(fold).toHaveFocus();
    resize(390);
    fireEvent.click(menuButton());
    const place = screen.getByText("Tasks").closest("a")!;
    place.focus();
    resize(1280);
    expect(place).toHaveFocus();
    resize(390);
    expect(menuButton()).toHaveFocus();
    const elsewhere = document.body.appendChild(document.createElement("button"));
    onTestFinished(() => elsewhere.remove());
    elsewhere.focus();
    resize(1280);
    resize(390);
    expect(elsewhere).toHaveFocus();
  });

  it("hands the focus on also when the browser has taken it from the hidden button first, and not when the person has left it", () => {
    render(<Frame />);
    const fold = shell().querySelector<HTMLElement>("[data-8gn1-shell-bar] > button:not([aria-haspopup])")!;
    menuButton().focus();
    menuButton().blur();
    resize(1280);
    expect(fold).toHaveFocus();
    vi.spyOn(fold, "getClientRects").mockReturnValue([new DOMRect()] as unknown as DOMRectList);
    fold.blur();
    resize(390);
    expect(document.body).toHaveFocus();
    // The open drawer's own panel, and a place at a desk.
    fireEvent.click(menuButton());
    act(() => (document.activeElement as HTMLElement).blur());
    resize(1280);
    expect(fold).toHaveFocus();
    const place = screen.getByText("Tasks").closest("a")!;
    place.focus();
    place.blur();
    resize(390);
    expect(menuButton()).toHaveFocus();
  });

  it("comes back closed when the navigation went while it was open", () => {
    const some = (nav: boolean) => (
      <TooltipProvider>
        <Shell data-testid="shell">
          {nav ? <ShellNav label="Main">Places</ShellNav> : null}
          <ShellBar />
        </Shell>
      </TooltipProvider>
    );
    const { rerender } = render(some(true));
    fireEvent.click(menuButton());
    expect(drawer().open).toBe(true);
    rerender(some(false));
    expect(frame()).toBe("");
    rerender(some(true));
    expect(drawer().open).toBe(false);
    fireEvent.click(menuButton());
    expect(drawer().open).toBe(true);
  });

  it("moves no page when it moves the focus, and leaves nothing behind when it is closed", () => {
    const focus = vi.spyOn(HTMLElement.prototype, "focus");
    render(<Frame />);
    fireEvent.click(menuButton());
    fireEvent.click(screen.getByLabelText("Close the navigation"));
    expect(focus.mock.calls.length).toBeGreaterThan(1);
    for (const [how] of focus.mock.calls) expect(how).toEqual({ preventScroll: true });
    expect(drawer().firstElementChild).not.toHaveAttribute("tabindex");
    // While it leaves it takes no press.
    expect(drawer()).toHaveClass("max-sm:not-open:pointer-events-none");
  });

  it("opens before late code has come, and throws nothing away that a person has written", async () => {
    let come: (part: { default: () => React.ReactElement }) => void = () => {};
    const late = new Promise<{ default: () => React.ReactElement }>((ok) => (come = ok));
    const Field = () => <input aria-label="Name" />;
    const Late = React.lazy(() => late);
    const Ready = React.lazy(() => ({ then: (done: (part: { default: typeof Field }) => void) => done({ default: Field }) }) as unknown as Promise<{ default: typeof Field }>);
    const page = (Part: React.ComponentType) => (
      <Frame>
        <React.Suspense fallback="Wait">
          <Part />
        </React.Suspense>
      </Frame>
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    const box = document.body.appendChild(document.createElement("div"));
    onTestFinished(() => box.remove());
    box.innerHTML = renderToString(page(Ready));
    const field = screen.getByLabelText<HTMLInputElement>("Name");
    const root = await act(async () => hydrateRoot(box, page(Late)));
    field.value = "Mara";
    fireEvent.click(menuButton());
    await later();
    expect(drawer().open).toBe(true);
    expect(screen.getByLabelText("Name")).toBe(field);
    await act(async () => come({ default: Field }));
    expect(screen.getByLabelText("Name")).toBe(field);
    expect(field.value).toBe("Mara");
    act(() => root.unmount());
  });
});

describe("a panel that is open in the drawer", () => {
  const OwnPanel = ({ kind = "auto", ...props }: { kind?: string } & React.HTMLAttributes<HTMLDivElement>) => (
    <Frame>
      <div popover={kind as "auto"} data-testid="panel" {...props}>
        Panel
      </div>
    </Frame>
  );
  const panel = () => screen.getByTestId("panel");
  const escape = () => {
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    // Safari up to 18 tells the dialog too, also when a panel has closed.
    act(() => void drawer().dispatchEvent(new Event("cancel", { cancelable: true })));
    fireEvent.keyUp(document.activeElement!, { key: "Escape" });
  };
  const beside = () => {
    giveWidth();
    tapBeside();
  };
  beforeEach(() => {
    onTestFinished(givePopover());
    giveDialog();
    phone();
  });

  it.each([
    ["the Escape key", escape],
    ["a press beside it", beside],
  ])("closes first, by %s, and the drawer by the next one", (_, press) => {
    render(<OwnPanel />);
    fireEvent.click(menuButton());
    act(() => panel().showPopover());
    press();
    expect(panel().matches(":popover-open")).toBe(false);
    expect(drawer().open).toBe(true);
    press();
    expect(drawer().open).toBe(false);
  });

  it("closes first also when it lets the key go no further, as our own Popover does", () => {
    render(<OwnPanel />);
    fireEvent.click(menuButton());
    act(() => panel().showPopover());
    const stop = (event: KeyboardEvent) => event.stopPropagation();
    window.addEventListener("keydown", stop, true);
    escape();
    window.removeEventListener("keydown", stop, true);
    expect(drawer().open).toBe(true);
  });

  it("does not count when it only shows itself, as a tooltip does", () => {
    render(<OwnPanel kind="manual" role="tooltip" />);
    for (const press of [escape, beside]) {
      fireEvent.click(menuButton());
      act(() => panel().showPopover());
      press();
      expect(drawer().open).toBe(false);
      act(() => panel().hidePopover());
    }
  });

  it("does not hold the Escape key back when the key does not close it", () => {
    render(<OwnPanel kind="manual" />);
    fireEvent.click(menuButton());
    act(() => panel().showPopover());
    escape();
    expect(drawer().open).toBe(false);
  });

  it("is not remembered: a way back without a key closes the drawer", () => {
    render(<OwnPanel />);
    fireEvent.click(menuButton());
    act(() => panel().showPopover());
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    fireEvent.keyUp(document.activeElement!, { key: "Escape" });
    act(() => void drawer().dispatchEvent(new Event("cancel", { cancelable: true })));
    expect(drawer().open).toBe(false);
  });
});

describe("the frame on a phone", () => {
  it("has each place once, and the navigation is always in the page", () => {
    windowOf(390);
    render(<Frame />);
    expect(document.querySelectorAll("nav[aria-label=Main]")).toHaveLength(1);
    expect(screen.getAllByText("Tasks")).toHaveLength(1);
  });

  it("is decided by the stylesheet: at a desk the dialog has no box, and on a phone it is hidden until it opens", () => {
    render(<Frame />);
    expect(drawer().style.display).toBe("contents");
    expect(drawer()).toHaveClass("max-sm:not-open:hidden!", "max-sm:open:block!");
    for (const button of [menuButton(), drawer().querySelector("[aria-label='Close the navigation']")!]) {
      expect(button).toHaveStyle({ display: "none" });
      // As a class too, for a strict content policy: it throws away a style that a server wrote.
      expect(button).toHaveClass("hidden");
      expect(button).not.toHaveClass("inline-flex");
    }
    expect(drawer()).toHaveClass("sm:contents!");
    expect(menuButton()).toHaveClass("max-sm:[[data-8gn1-shell]:has([data-8gn1-shell-nav])_&]:inline-flex!");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("closes the drawer when the browser closes it by itself, at a second Escape", async () => {
    giveDialog();
    phone();
    render(<Frame />);
    fireEvent.click(menuButton());
    drawer().close();
    await later();
    expect(menuButton()).toHaveAttribute("aria-expanded", "false");
    expect(menuButton()).toHaveFocus();
    fireEvent.click(menuButton());
    expect(drawer().open).toBe(true);
  });

  it("does not close for a file field inside that says `cancel` or a dialog inside that says `close`", async () => {
    giveDialog();
    phone();
    render(
      <Frame>
        <input type="file" data-testid="file" />
      </Frame>,
    );
    fireEvent.click(menuButton());
    const cancel = new Event("cancel", { bubbles: true, cancelable: true });
    act(() => void screen.getByTestId("file").dispatchEvent(cancel));
    act(() => void screen.getByTestId("file").dispatchEvent(new Event("close", { bubbles: true })));
    expect(cancel.defaultPrevented).toBe(false);
    expect(drawer().open).toBe(true);
  });

  it("tells the page how tall the bar is that lies over it, and only on a phone", () => {
    const watched = new Map<Element, () => void>();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        private own: Element[] = [];
        constructor(private tell: () => void) {}
        observe(el: Element) {
          this.own.push(el);
          watched.set(el, this.tell);
        }
        disconnect() {
          for (const el of this.own) watched.delete(el);
        }
      },
    );
    windowOf(390);
    const { unmount } = render(<Frame />);
    const bar = screen.getByRole("banner");
    vi.spyOn(bar, "offsetHeight", "get").mockReturnValue(71);
    watched.get(bar)!();
    expect(document.documentElement.style.scrollPaddingTop).toBe("71px");
    resize(1280);
    expect(document.documentElement.style.scrollPaddingTop).toBe("");
    expect(watched.has(bar)).toBe(false);
    unmount();
    // Without a navigation it does not stay, and lies over nothing. One that comes later is heard of.
    resize(390);
    const late = (nav: boolean) => (
      <TooltipProvider>
        <Shell>
          {nav ? <ShellNav label="Main">Places</ShellNav> : null}
          <ShellBar />
        </Shell>
      </TooltipProvider>
    );
    const { rerender } = render(late(false));
    expect(watched.has(screen.getByRole("banner"))).toBe(false);
    rerender(late(true));
    expect(watched.has(screen.getByRole("banner"))).toBe(true);
    rerender(late(false));
    expect(watched.has(screen.getByRole("banner"))).toBe(false);
  });

  it("keeps the bar in sight only where it holds the menu button, and the stylesheet decides it, so that a late navigation moves nothing", () => {
    windowOf(390);
    render(<Frame />);
    const bar = screen.getByRole("banner");
    expect(bar).toHaveClass("max-sm:[[data-8gn1-shell]:has([data-8gn1-shell-nav])_&]:sticky", "max-sm:top-0");
    expect(bar.className.split(" ").filter((name) => /sticky/.test(name))).toHaveLength(1);
  });
});

describe("the bar's actions on a phone", () => {
  const Bar = ({ children, ...props }: ShellProps) => (
    <TooltipProvider>
      <Shell data-testid="shell" {...props}>
        <ShellBar>
          <ShellActions data-testid="actions">{children}</ShellActions>
        </ShellBar>
      </Shell>
    </TooltipProvider>
  );
  const more = (words = "More actions") => screen.getByTestId("actions").querySelector<HTMLElement>(`[aria-label="${words}"]`)!;
  const openMenu = () => {
    fireEvent.pointerDown(more(), { button: 0 });
    fireEvent.click(more());
  };
  const entries = () => screen.queryAllByRole("menuitem", { hidden: true });
  const entry = (words: string) => entries().find((el) => el.textContent === words)!;
  const inBar = () => [...screen.getByTestId("actions").children].map((el) => `${el.getAttribute("aria-label") ?? el.textContent}${el.classList.contains("max-sm:hidden") ? ", folded" : ""}`);
  beforeEach(() => {
    onTestFinished(givePopover());
    windowOf(390);
  });

  it("keeps the main one, puts the others in the menu, and leaves what is no Button where it is", () => {
    const Own = ({ children }: { variant: "secondary"; children: string }) => <Button variant="secondary">{children}</Button>;
    render(
      <Bar>
        <input aria-label="Search" />
        <Button variant="secondary">Print</Button>
        <Own variant="secondary">Own</Own>
        <Button variant="ghost" iconOnly aria-label="Share">
          <svg />
        </Button>
        <Button variant="ghost" iconOnly title="Nameless">
          <svg />
        </Button>
        <Button variant="destructive">Delete</Button>
        <Button>New file</Button>
      </Bar>,
    );
    expect(inBar()).toEqual(["Search", "Print, folded", "Own", "Share, folded", "", "Delete, folded", "More actions", "New file"]);
    expect(entries()).toHaveLength(0);
    openMenu();
    expect(entries().map((el) => el.textContent)).toEqual(["Print", "Share", "Delete"]);
    expect(entry("Share").querySelector("svg")).not.toBeNull();
    expect(entry("Delete").className).toMatch(/danger/);
    expect(entry("Print").className).not.toMatch(/danger/);
  });

  it("has no menu when only main actions stand in the bar", () => {
    render(
      <Bar>
        <Button>New file</Button>
        <Button variant="primary">Save</Button>
      </Bar>,
    );
    expect(more()).toBeNull();
  });

  it("names the menu in the client's words, and shows its button only on a phone", () => {
    render(
      <Bar moreActionsLabel="Mehr">
        <Button variant="secondary">Print</Button>
      </Bar>,
    );
    expect(more("Mehr")).toHaveStyle({ display: "none" });
    expect(more("Mehr")).toHaveClass("max-sm:inline-flex!");
  });

  it("presses the button in the bar, so a handler and a form hear what they hear at a desk", async () => {
    const pressed = vi.fn();
    const sent = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <Bar>
        <Button variant="secondary" onClick={pressed}>
          Print
        </Button>
        <Button variant="secondary" type="submit" form="own">
          Send
        </Button>
        <form id="own" onSubmit={sent} />
      </Bar>,
    );
    openMenu();
    fireEvent.click(entry("Print"));
    await later();
    expect(pressed).toHaveBeenCalledOnce();
    expect(pressed).toHaveBeenCalledWith(expect.objectContaining({ target: screen.getByTestId("actions").children[0] }));
    openMenu();
    fireEvent.click(entry("Send"));
    await later();
    expect(sent).toHaveBeenCalledOnce();
  });

  it("keeps a link a link, with its own press, and gives its id and its ref to one element only", () => {
    const link = React.createRef<HTMLAnchorElement>();
    const [onLink, onButton] = [vi.fn(), vi.fn()];
    render(
      <Bar>
        <Button variant="secondary" asChild onClick={onButton}>
          <a href="#log" id="log" ref={link} onClick={onLink}>
            Log
          </a>
        </Button>
      </Bar>,
    );
    openMenu();
    expect(entry("Log").tagName).toBe("A");
    expect(entry("Log")).toHaveAttribute("href", "#log");
    expect(document.querySelectorAll("#log")).toHaveLength(1);
    expect(link.current).toBe(document.getElementById("log"));
    fireEvent.click(entry("Log"));
    expect(onLink).toHaveBeenCalledOnce();
    expect(onButton).toHaveBeenCalledOnce();
  });

  it("presses the right button, whatever stands before it", async () => {
    const pressed = vi.fn();
    render(
      <Bar>
        <input aria-label="Search" />
        <Button>New file</Button>
        {["Print", "Share", "Delete"].map((words) => (
          <Button key={words} variant="secondary" onClick={() => pressed(words)}>
            {words}
          </Button>
        ))}
      </Bar>,
    );
    for (const words of ["Share", "Delete", "Print"]) {
      openMenu();
      fireEvent.click(entry(words));
      await later();
    }
    expect(pressed.mock.calls.flat()).toEqual(["Share", "Delete", "Print"]);
  });

  it("closes the menu also for a router's link, which stops the browser's own way there", () => {
    const go = vi.fn((event: React.MouseEvent) => event.preventDefault());
    render(
      <Bar>
        <Button variant="secondary" asChild>
          <a href="/log" onClick={go}>
            Log
          </a>
        </Button>
      </Bar>,
    );
    openMenu();
    fireEvent.click(entry("Log"));
    expect(go).toHaveBeenCalledOnce();
    expect(more()).toHaveAttribute("aria-expanded", "false");
  });

  it("copies only a link, and presses what is anything else in the bar", async () => {
    const [chosen, sent] = [vi.fn(), vi.fn()];
    const Send = ({ children = "Send it", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
      <button type="button" {...props} onClick={sent}>
        {children}
      </button>
    );
    const Way = (props: React.AnchorHTMLAttributes<HTMLAnchorElement>) => <a href="/way" {...props} />;
    render(
      <Bar>
        <Button variant="secondary" asChild>
          <label>
            Upload
            <input type="file" onClick={chosen} />
          </label>
        </Button>
        <Button variant="secondary" asChild>
          <Send />
        </Button>
        <Button variant="secondary" asChild>
          <Way>Way</Way>
        </Button>
      </Bar>,
    );
    openMenu();
    expect(entries().map((el) => `${el.tagName} ${el.textContent}`)).toEqual(["DIV Upload", "DIV Send it", "A Way"]);
    expect(document.querySelectorAll("input[type=file]")).toHaveLength(1);
    fireEvent.click(entry("Upload"));
    await later();
    expect(chosen).toHaveBeenCalledOnce();
    openMenu();
    fireEvent.click(entry("Send it"));
    await later();
    expect(sent).toHaveBeenCalledOnce();
  });

  it("switches a link off with its button, and gives an entry the name that the button has", () => {
    const go = vi.fn((event: React.MouseEvent) => event.preventDefault());
    render(
      <Bar>
        {["disabled", "loading"].map((off) => (
          <Button key={off} variant="secondary" asChild {...{ [off]: true }} onClick={go}>
            <a href="/log">{off}</a>
          </Button>
        ))}
        <Button variant="secondary" aria-label="Print this page">
          Print
        </Button>
        <Button variant="ghost" iconOnly aria-label="Share">
          <svg />
        </Button>
      </Bar>,
    );
    openMenu();
    expect(entry("disabled")).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(entry("disabled"));
    expect(go).not.toHaveBeenCalled();
    expect(entry("Print")).toHaveAttribute("aria-label", "Print this page");
    expect(entry("Share")).not.toHaveAttribute("aria-label");
  });

  it("switches an entry off with its button, also while it is loading", async () => {
    const pressed = vi.fn();
    render(
      <Bar>
        <Button variant="secondary" disabled onClick={pressed}>
          Off
        </Button>
        <Button variant="secondary" loading onClick={pressed}>
          Busy
        </Button>
        <Button variant="secondary">On</Button>
      </Bar>,
    );
    openMenu();
    expect(entries().map((el) => el.getAttribute("aria-disabled") === "true")).toEqual([true, true, false]);
    fireEvent.click(entry("Off"));
    fireEvent.click(entry("Busy"));
    await later();
    expect(pressed).not.toHaveBeenCalled();
  });

  it("closes the menu when the window becomes wide", () => {
    render(
      <Bar>
        <Button variant="secondary">Print</Button>
      </Bar>,
    );
    openMenu();
    expect(more()).toHaveAttribute("aria-expanded", "true");
    resize(1280);
    expect(more()).toHaveAttribute("aria-expanded", "false");
  });
});

describe("the trail on a phone", () => {
  it("is one step back and the title, also beside a navigation, and the stylesheet decides it", () => {
    render(
      <Frame
        trail={
          <>
            <Breadcrumb href="#harbour">Harbour</Breadcrumb>
            <Breadcrumb href="#quays">Quays</Breadcrumb>
            <Breadcrumb href="#north">North quay</Breadcrumb>
            <Breadcrumb current>Berth 14</Breadcrumb>
          </>
        }
      />,
    );
    const names = [...document.querySelectorAll('nav[aria-label="Breadcrumb"] > ol > li')];
    const onPhone = names.filter((li) => !li.classList.contains("max-sm:hidden"));
    expect(onPhone.map((li) => li.textContent)).toEqual(["North quay", "Berth 14"]);
    for (const li of onPhone) for (const line of li.querySelectorAll(":scope > svg")) expect(line).toHaveClass("max-sm:hidden");
    expect(onPhone[0]!.querySelector("[data-8gn1-back]")).toHaveClass("hidden", "max-sm:inline-block");
    expect(screen.getByRole("heading", { level: 1 })).toHaveClass("max-sm:whitespace-normal", "max-sm:wrap-anywhere");
  });
});

describe("a section", () => {
  let take = () => {};
  beforeEach(() => void (take = givePopover()));
  afterEach(() => take());

  /** `at`: the place the person is at. */
  const Projects = ({ at, inside, ...props }: Partial<ShellNavSectionProps> & { at?: string; inside?: React.ReactNode }) => (
    <ShellNavSection label="Projects" icon={<svg />} data-testid="section" {...props}>
      {inside ?? (
        <>
          <ShellNavItem href="#active" current={at === "Active"} badge="4">
            Active
          </ShellNavItem>
          <ShellNavItem href="#archive" current={at === "Archive"}>
            Archive
          </ShellNavItem>
        </>
      )}
    </ShellNavSection>
  );
  const Side = ({ folded = false, ...props }: React.ComponentProps<typeof Projects> & { folded?: boolean }) => (
    <Frame navFolded={folded}>
      <Projects {...props} />
      <ShellNavItem href="#files" icon={<svg />} current={props.at === "Files"}>
        Files
      </ShellNavItem>
    </Frame>
  );
  const section = () => screen.getByTestId("section");
  const button = () => screen.getByRole("button", { name: "Projects" });
  const places = () => document.getElementById(button().id.replace("-name", "-places"))!;
  const panel = () => section().querySelector<HTMLElement>("[data-8gn1-popover-content]");
  const isOpen = () => {
    expect(button()).toHaveAttribute("aria-expanded", section().dataset.open === "true" ? "true" : "false");
    return section().dataset.open;
  };

  it("is a button with a name, no link, and its places are a group with that name", () => {
    render(<Side defaultOpen />);
    expect(section()).toHaveAttribute("data-8gn1-shell-nav-section", "");
    expect(button()).toHaveAttribute("type", "button");
    expect(button()).toHaveAttribute("aria-controls", places().id);
    expect(button()).not.toHaveAttribute("aria-haspopup");
    expect(screen.getByRole("group", { name: "Projects" })).toBe(places());
    // `overflow-hidden` still scrolls, to the current place, and then a shut section shows the middle of itself.
    expect(places().firstElementChild).toHaveClass("overflow-clip");
    expect(within(places()).getAllByRole("link").map((el) => el.textContent)).toEqual(["Active 4", "Archive"]);
  });

  it("is closed until somebody says something, or the current place is inside", () => {
    const { unmount } = render(<Side />);
    expect(isOpen()).toBe("auto");
    unmount();
    render(<Side at="Archive" />);
    expect(isOpen()).toBe("true");
  });

  it("leaves it to the stylesheet on a page from a server, so nothing moves when the code has run", async () => {
    const said = vi.spyOn(console, "error").mockImplementation(() => {});
    const page = document.createElement("div");
    const own = <Side inside={React.createElement(() => <ShellNavItem href="#active" current>Active</ShellNavItem>)} />;
    page.innerHTML = renderToString(own);
    said.mockClear();
    document.body.append(page);
    onTestFinished(() => page.remove());
    const root = page.querySelector<HTMLElement>("[data-testid=section]")!;
    const list = root.querySelector('[role="group"]')!;
    expect(root.dataset.open).toBe("auto");
    // Closed, and open when the current place is inside or somebody has said so.
    const arrow = root.querySelector("button > svg:last-child")!;
    expect(list).toHaveClass("invisible", "grid-rows-[0fr]");
    expect(arrow).toHaveClass("rotate-[calc(var(--mirror)*-90deg)]");
    for (const when of ["data-[open=true]", "[[data-open=auto]:has([aria-current=page])]"]) expect(arrow).toHaveClass(`group-${when}/section:rotate-0`);
    for (const when of ["data-[open=true]", "[[data-open=auto]:has([aria-current=page])]"]) expect(list).toHaveClass(`group-${when}/section:visible`, `group-${when}/section:grid-rows-[1fr]`);
    expect(root.matches("[data-open=auto]:has([aria-current=page])")).toBe(true);
    const drawn = () => [...page.querySelectorAll("*")].map((el) => `${el.tagName} ${el.getAttribute("class")}`).join("\n");
    const before = drawn();
    const app = await act(async () => hydrateRoot(page, own));
    expect(drawn()).toBe(before);
    expect(root.dataset.open).toBe("true");
    expect(said).not.toHaveBeenCalled();
    act(() => app.unmount());
  });

  it("opens and closes on a press, and with Enter and the space bar", async () => {
    const onOpenChange = vi.fn();
    render(<Side onOpenChange={onOpenChange} />);
    await userEvent.click(button());
    expect(isOpen()).toBe("true");
    expect(panel()).toBeNull();
    await userEvent.keyboard("{Enter}");
    expect(isOpen()).toBe("false");
    await userEvent.keyboard(" ");
    expect(isOpen()).toBe("true");
    expect(button()).toHaveFocus();
    expect(onOpenChange.mock.calls).toEqual([[true], [false], [true]]);
  });

  it("leaves the state to its owner", async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Side open={false} at="Active" onOpenChange={onOpenChange} />);
    expect(isOpen()).toBe("false");
    await userEvent.click(button());
    expect(isOpen()).toBe("false");
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true);
    rerender(<Side open at="Active" onOpenChange={onOpenChange} />);
    expect(isOpen()).toBe("true");
  });

  it("does not open by itself when its owner says closed", () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Side open={false} at="Files" onOpenChange={onOpenChange} />);
    rerender(<Side open={false} at="Active" onOpenChange={onOpenChange} />);
    expect(isOpen()).toBe("false");
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("opens when the person comes to a place inside, and stays open when they leave", async () => {
    const { rerender } = render(<Side at="Files" />);
    rerender(<Side at="Active" />);
    expect(isOpen()).toBe("true");
    rerender(<Side at="Files" />);
    expect(isOpen()).toBe("true");
    await userEvent.click(button());
    rerender(<Side at="Archive" />);
    expect(isOpen()).toBe("true");
  });

  it("opens again when the person comes back to the place they began at", async () => {
    const { rerender } = render(<Side at="Active" />);
    await userEvent.click(button());
    rerender(<Side at="Files" />);
    expect(isOpen()).toBe("false");
    rerender(<Side at="Active" />);
    expect(isOpen()).toBe("true");
  });

  it("stays closed when its places are drawn again or come late, and says that it is open when they come open", async () => {
    const said = (keys: string[]) => keys.map((key) => <ShellNavItem key={key} href={`#${key}`} current={key === "Active"}>{key}</ShellNavItem>);
    const { rerender, unmount } = render(<Side inside={said(["Active"])} />);
    await userEvent.click(button());
    rerender(<Side inside={said([])} />);
    rerender(<Side inside={said(["Active", "Archive"])} />);
    expect(isOpen()).toBe("false");
    unmount();
    render(<Side inside={<></>} />).rerender(<Side inside={said(["Active"])} />);
    await waitFor(() => expect(isOpen()).toBe("true"));
  });

  it("hears a link that marks itself, so the first press closes it", async () => {
    const links = (at: string) => (
      <ShellNavItem asChild>
        <a href="#active" aria-current={at === "Active" ? "page" : undefined}>
          Active
        </a>
      </ShellNavItem>
    );
    const { rerender } = render(<Side inside={links("Files")} />);
    expect(isOpen()).toBe("auto");
    rerender(<Side inside={links("Active")} />);
    await waitFor(() => expect(isOpen()).toBe("true"));
    await userEvent.click(button());
    expect(isOpen()).toBe("false");
  });

  it("stays closed with the current place inside when somebody closed it, and says so with its colour", async () => {
    const holds = "group-[[data-open=false]:has([aria-current=page])]/section:text-accent-text";
    const { rerender, unmount } = render(<Side at="Active" />);
    await userEvent.click(button());
    rerender(<Side at="Active" />);
    expect(isOpen()).toBe("false");
    expect(button()).toHaveClass(holds);
    expect(section().matches("[data-open=false]:has([aria-current=page])")).toBe(true);
    unmount();
    render(
      <React.StrictMode>
        <Side at="Active" defaultOpen={false} />
      </React.StrictMode>,
    );
    expect(isOpen()).toBe("false");
  });

  it("draws no icon on a place inside, and stands it under the section's name", () => {
    render(<Side defaultOpen inside={<ShellNavItem href="#active" icon={<svg data-testid="icon" />}>Active</ShellNavItem>} />);
    expect(screen.queryByTestId("icon")).toBeNull();
    const place = screen.getByRole("link", { name: "Active" });
    expect(place).toHaveClass("ps-8", "focus-ring-inside");
    // The places go as a whole when the navigation folds, so nothing in them folds.
    expect(place.innerHTML).not.toContain("nav-folded");
    expect(places()).toHaveClass("sm:group-data-[nav-folded=true]/shell:hidden", "sm:max-lg:group-data-[nav-folded=auto]/shell:hidden");
  });

  it("opens and closes in the drawer of a phone, and only a place closes that", async () => {
    giveDialog();
    phone();
    const onOpenChange = vi.fn();
    render(<Side onOpenChange={onOpenChange} />);
    fireEvent.click(menuButton());
    expect(drawer().open).toBe(true);
    tap(button(), 40, 300);
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(isOpen()).toBe("true");
    expect(panel()).toBeNull();
    tap(button(), 40, 340);
    expect(isOpen()).toBe("false");
    tap(button(), 40, 380);
    await later();
    expect(drawer().open).toBe(true);
    tap(within(places()).getByRole("link", { name: /Archive/ }), 60, 420);
    expect(drawer().open).toBe(false);
    expect(menuButton()).toHaveFocus();
    // It is as the person left it.
    fireEvent.click(menuButton());
    expect(isOpen()).toBe("true");
  });

  it("closes the drawer for a button as a place, such as one that opens a dialog", () => {
    giveDialog();
    phone();
    const rules = vi.fn();
    render(<Side defaultOpen inside={<ShellNavItem asChild><button type="button" onClick={rules}>Rules</button></ShellNavItem>} />);
    fireEvent.click(menuButton());
    tap(within(places()).getByRole("button", { name: "Rules" }), 60, 520);
    expect(rules).toHaveBeenCalledOnce();
    expect(drawer().open).toBe(false);
  });

  it.each([
    ["the place, when the navigation is open", false],
    ["the section's button, when it is folded", true],
  ])("gives the focus of a place in the drawer to %s in a wide window", async (_name, folded) => {
    giveDialog();
    phone();
    render(<Side folded={folded} at="Active" />);
    fireEvent.click(menuButton());
    const place = within(places()).getByRole("link", { name: /Active/ });
    act(() => place.focus());
    resize(1280);
    expect(folded ? button() : place).toHaveFocus();
  });

  describe("in a folded navigation", () => {
    it("opens a panel beside its icon, with its name as a heading and its places", async () => {
      const onOpenChange = vi.fn();
      render(<Side folded at="Archive" onOpenChange={onOpenChange} />);
      expect(panel()).toBeNull();
      expect(button()).toHaveAttribute("aria-expanded", "false");
      const holds = "group-has-[[aria-current=page]]/section:text-accent-text";
      expect(button()).toHaveClass(`sm:group-data-[nav-folded=true]/shell:${holds}`, `sm:max-lg:group-data-[nav-folded=auto]/shell:${holds}`);
      await userEvent.click(button());
      expect(button()).toHaveAttribute("aria-expanded", "true");
      expect(button()).toHaveAttribute("aria-controls", panel()!.id);
      expect(panel()).toHaveAttribute("role", "group");
      expect(panel()).toHaveAccessibleName("Projects");
      expect(panel()!.firstElementChild).toHaveTextContent("Projects");
      const links = within(panel()!).getAllByRole("link");
      expect(links.map((el) => el.textContent)).toEqual(["Active 4", "Archive"]);
      expect(links[1]).toHaveAttribute("aria-current", "page");
      for (const link of links) expect(link).not.toHaveClass("ps-8");
      // The panel is a moment. It says nothing of the section in an open navigation.
      expect(onOpenChange).not.toHaveBeenCalled();
      expect(section().dataset.open).toBe("true");
    });

    it("is walked by the Tab key, and Escape goes back to the icon", async () => {
      render(<Side folded />);
      act(() => button().focus());
      await userEvent.keyboard("{Enter}");
      expect(panel()).toHaveFocus();
      const [active, archive] = within(panel()!).getAllByRole("link");
      await userEvent.tab();
      expect(active).toHaveFocus();
      await userEvent.tab();
      expect(archive).toHaveFocus();
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(panel()).toBeNull());
      expect(button()).toHaveFocus();
    });

    it("closes when a place in it is pressed, also when a router prevents the event, and leaves the current one alone", async () => {
      const onClick = vi.fn((event: React.MouseEvent) => event.preventDefault());
      render(<Side folded inside={<ShellNavItem href="#active" current onClick={onClick}>Active</ShellNavItem>} />);
      await userEvent.click(button());
      await userEvent.click(within(panel()!).getByRole("link"));
      expect(onClick).toHaveBeenCalledOnce();
      await waitFor(() => expect(panel()).toBeNull());
      expect(section().matches(":has([aria-current=page])")).toBe(true);
    });

    it("closes on a press outside, and when the navigation unfolds", async () => {
      const { rerender } = render(<Side folded />);
      await userEvent.click(button());
      await userEvent.click(screen.getByText("In the page"));
      await waitFor(() => expect(panel()).toBeNull());
      await userEvent.click(button());
      expect(panel()).not.toBeNull();
      rerender(<Side />);
      await waitFor(() => expect(panel()).toBeNull());
      rerender(<Side folded />);
      expect(panel()).toBeNull();
    });

    it("has its name as a tooltip, but not while the panel is open, and its places have none", async () => {
      render(<Side folded />);
      await userEvent.tab();
      await userEvent.tab();
      await userEvent.tab();
      expect(button()).toHaveFocus();
      expect(tips().map((el) => el.textContent)).toEqual(["Projects"]);
      await userEvent.keyboard("{Enter}");
      await userEvent.tab();
      expect(within(panel()!).getAllByRole("link")[0]).toHaveFocus();
      expect(tips()).toEqual([]);
      // Back on the icon, with the panel still open.
      await userEvent.tab({ shift: true });
      act(() => button().focus());
      expect(panel()).toHaveAttribute("data-state", "open");
      expect(tips()).toEqual([]);
    });

    it("keeps your ref and your id on the place that stays in the page", async () => {
      const ref = React.createRef<HTMLAnchorElement>();
      render(<Side folded inside={<ShellNavItem href="#active" id="active" ref={ref}>Active</ShellNavItem>} />);
      const stays = ref.current;
      expect(stays).not.toBeNull();
      await userEvent.click(button());
      expect(ref.current).toBe(stays);
      expect(document.querySelectorAll("#active")).toHaveLength(1);
      expect(stays).toHaveAttribute("id", "active");
      await userEvent.click(within(panel()!).getByRole("link"));
      await waitFor(() => expect(panel()).toBeNull());
      expect(ref.current).toBe(stays);
    });

    it("keeps the ref and the id of your own link on the one that stays, and nothing of its own is lost", async () => {
      const ref = React.createRef<HTMLAnchorElement>();
      const said = vi.spyOn(console, "error").mockImplementation(() => {});
      const Link = React.forwardRef<HTMLAnchorElement, React.AnchorHTMLAttributes<HTMLAnchorElement>>((props, given) => <a id="from-the-link" {...props} ref={given} />);
      render(
        <Side
          folded
          inside={
            <>
              <ShellNavItem asChild>
                <a href="#active" id="active" ref={ref} title="Mine">
                  Active
                </a>
              </ShellNavItem>
              <ShellNavItem asChild>
                <Link href="#archive">Archive</Link>
              </ShellNavItem>
            </>
          }
        />,
      );
      const stays = ref.current;
      expect(stays).not.toBeNull();
      await userEvent.click(button());
      expect(ref.current).toBe(stays);
      expect(document.querySelectorAll("#active")).toHaveLength(1);
      const [active, archive] = within(panel()!).getAllByRole("link");
      expect(active).toHaveAttribute("title", "Mine");
      expect(archive).toHaveAttribute("id", "from-the-link");
      expect(said).not.toHaveBeenCalled();
      said.mockRestore();
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(panel()).toBeNull());
      expect(ref.current).toBe(stays);
    });

    it.each(["around the place", "inside it"])("lets a place open a menu, with the trigger %s", async (where) => {
      const chosen = vi.fn();
      const more = <button type="button">More</button>;
      render(
        <Side
          folded
          inside={
            <DropdownMenu>
              {where === "inside it" ? (
                <ShellNavItem asChild>
                  <DropdownMenuTrigger>More</DropdownMenuTrigger>
                </ShellNavItem>
              ) : (
                <DropdownMenuTrigger asChild>
                  <ShellNavItem asChild>{more}</ShellNavItem>
                </DropdownMenuTrigger>
              )}
              <DropdownMenuContent>
                <DropdownMenuItem onSelect={chosen}>Export</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          }
        />,
      );
      await userEvent.click(button());
      await userEvent.click(within(panel()!).getByRole("button", { name: "More" }));
      expect(panel()).toHaveAttribute("data-state", "open");
      expect(screen.getByRole("menu")).toHaveAccessibleName("More");
      await userEvent.click(screen.getByRole("menuitem", { name: "Export" }));
      expect(chosen).toHaveBeenCalledOnce();
      expect(panel()).toHaveAttribute("data-state", "open");
    });

    it("leaves the ref and the id to a trigger of another library", async () => {
      const seen: (string | undefined)[] = [];
      render(<Side folded inside={<ShellNavItem aria-haspopup="menu" id="theirs" ref={(el: HTMLElement | null) => void (el?.closest("[data-8gn1-popover-content]") && seen.push(el.id))} />} />);
      await userEvent.click(button());
      expect(new Set(seen)).toEqual(new Set(["theirs"]));
    });

    it("lets a place have a tooltip of yours", async () => {
      render(
        <Side
          folded
          inside={
            <Tooltip>
              <TooltipTrigger asChild>
                <ShellNavItem href="#active">Active</ShellNavItem>
              </TooltipTrigger>
              <TooltipContent>Four are late</TooltipContent>
            </Tooltip>
          }
        />,
      );
      await userEvent.click(button());
      const place = within(panel()!).getByRole("link");
      await userEvent.tab();
      expect(place).toHaveFocus();
      expect(place).toHaveAccessibleDescription("Four are late");
      // It knows the place it stands beside.
      expect(screen.getByText("Four are late").closest<HTMLElement>("[popover]")!.style.top).not.toBe("");
      await userEvent.click(place);
      await waitFor(() => expect(panel()).toBeNull());
    });

    it("shows no tooltip after a place was pressed, until the pointer comes again or the focus leaves", async () => {
      // Safari says so of a focus that a press gave back.
      const matches = Element.prototype.matches;
      Element.prototype.matches = function (selector: string) {
        return selector === ":focus-visible" || matches.call(this, selector);
      };
      onTestFinished(() => void (Element.prototype.matches = matches));
      const user = userEvent.setup();
      render(<Side folded />);
      await user.click(button());
      await user.click(within(panel()!).getAllByRole("link")[0]!);
      await waitFor(() => expect(panel()).toBeNull());
      act(() => button().focus());
      expect(button()).toHaveFocus();
      expect(tips()).toEqual([]);
      await user.hover(button());
      await waitFor(() => expect(tips().map((el) => el.textContent)).toEqual(["Projects"]));
      // The same, and now the focus leaves and comes back.
      await user.click(button());
      await user.click(within(panel()!).getAllByRole("link")[0]!);
      await waitFor(() => expect(panel()).toBeNull());
      act(() => button().focus());
      expect(tips()).toEqual([]);
      await user.tab();
      await user.tab({ shift: true });
      expect(button()).toHaveFocus();
      expect(tips().map((el) => el.textContent)).toEqual(["Projects"]);
      // From the keyboard the name is said at once.
      await user.keyboard("{Enter}");
      await user.tab();
      await user.keyboard("{Enter}");
      await waitFor(() => expect(panel()).toBeNull());
      expect(button()).toHaveFocus();
      expect(tips().map((el) => el.textContent)).toEqual(["Projects"]);
    });

    it("says its name the first time, when the app has moved the focus into the page itself", async () => {
      const user = userEvent.setup();
      const into = () => screen.getByRole("button", { name: "In the page" }).focus();
      render(<Side folded inside={<ShellNavItem href="#active" onClick={into}>Active</ShellNavItem>} />);
      await user.click(button());
      await user.click(within(panel()!).getByRole("link"));
      await waitFor(() => expect(panel()).toBeNull());
      expect(screen.getByRole("button", { name: "In the page" })).toHaveFocus();
      act(() => button().focus());
      expect(tips().map((el) => el.textContent)).toEqual(["Projects"]);
    });

    it.each([
      ["at once", async () => resize(390)],
      ["in turn", () => resizeInTurn(390)],
    ])("gives the focus to the menu button when the window becomes a phone's while the panel is open, and the parts hear of it %s", async (_name, turn) => {
      giveDialog();
      phone();
      resize(1280);
      render(<Side folded />);
      await userEvent.click(button());
      expect(panel()).toContainElement(document.activeElement as HTMLElement);
      // The drawer is shut then and not drawn, so the section's button takes no focus. jsdom would give it.
      vi.spyOn(button(), "focus").mockImplementation(() => {});
      await turn();
      expect(menuButton()).toHaveFocus();
      await waitFor(() => expect(panel()).toBeNull());
      expect(menuButton()).toHaveFocus();
    });

    it("has a name when only its icon is seen, and its panel is never taller than the window", async () => {
      render(<Side folded />);
      // Not seen, and still heard. In a browser: screenshots/shell-section.spec.ts.
      expect(within(button()).getByText("Projects")).toHaveClass("sm:group-data-[nav-folded=true]/shell:sr-only", "sm:max-lg:group-data-[nav-folded=auto]/shell:sr-only");
      await userEvent.click(button());
      expect(panel()).toHaveClass("max-h-4/5", "overflow-y-auto");
    });

    it("is not opened again by an Enter that is still held down", async () => {
      render(<Side folded />);
      expect(fireEvent.keyDown(button(), { key: "Enter", repeat: true })).toBe(false);
      expect(fireEvent.keyDown(button(), { key: "Enter" })).toBe(true);
    });
  });
});
