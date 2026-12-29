import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { givePopover } from "../../lib/testing/give-popover";
import { Breadcrumb, Breadcrumbs } from "../breadcrumbs/breadcrumbs";
import { Density } from "../density/density";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../dropdown-menu/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../tooltip/tooltip";
import { Shell, ShellActions, ShellBar, ShellBrand, ShellMain, ShellNav, ShellNavFooter, ShellNavGroup, ShellNavItem, ShellNavSection, ShellSplash, type ShellNavSectionProps, type ShellProps } from "./shell";

/** A window of this width. jsdom has none: it answers no media query at all. */
let resize: (width: number) => void = () => {};
function windowOf(width: number) {
  const listeners = new Set<() => void>();
  let now = width;
  const matches = (query: string) => {
    if (query === "not all and (min-width: 64rem)") return now < 1024;
    if (query === "(max-width: 639.98px)") return now < 640;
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
    expect(screen.getByRole("navigation", { name: "Main" })).toHaveClass("sm:overflow-y-auto", "relative");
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
    expect(screen.getByRole("link", { name: "Harbour" })).toHaveClass("sm:sticky", "sm:top-0");
    expect(screen.getByRole("navigation", { name: "Main" })).toHaveClass("sm:scroll-pt-14");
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
    expect(account).toHaveClass("sm:sticky", "sm:bottom-0");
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
    expect(screen.getByRole("link", { name: "Files" })).toHaveClass("control-md", "max-sm:control-lg", "corner-sm", "focus-ring");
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
  const NO_NAV = "group-not-has-[[data-8gn1-shell-nav]]/shell:";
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
    new Set([...shell().querySelectorAll("*")].flatMap((el) => [...el.classList].flatMap((one) => /group-(?:not-)?has-\[(.+)\]\/shell:/.exec(one)?.[1]?.replaceAll("_", " ") ?? [])));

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
    expect(fold()).toHaveClass("hidden", "sm:group-has-[[data-8gn1-shell-nav]]/shell:inline-flex");
    expect(fold()).not.toHaveClass("inline-flex");
    expect(screen.getByRole("banner")).toHaveClass("px-4", "sm:group-has-[[data-8gn1-shell-nav]]/shell:ps-2");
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
    expect(screen.getByRole("navigation")).toHaveClass("min-w-0", `${NO_NAV}grow`, `max-sm:${NO_NAV}basis-24`);
    expect(screen.getByRole("heading", { level: 1 })).toHaveClass("truncate", `max-sm:${NO_NAV}whitespace-normal`, `max-sm:${NO_NAV}wrap-anywhere`);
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
    expect(arrow).toHaveClass("[li:dir(rtl)_&]:-scale-x-100");
    // The link takes its direction from its own words, so it must not decide.
    expect(arrow.closest("a")).toHaveAttribute("dir", "auto");
    expect(arrow.closest("li")).not.toHaveAttribute("dir");
    expect(arrow.closest("a")!.firstChild).toBe(arrow);
    expect(arrow.getAttribute("class")).not.toContain("rtl:");
  });

  it("has a copy of the step back in the row only when it waits behind the dots, and only for the short trail", () => {
    const { unmount } = render(<Bare />);
    expect(document.querySelectorAll('nav[aria-label="Breadcrumb"] > ol > li')).toHaveLength(3);
    unmount();
    render(<Bare trail={[...[..."ABC"].map((one) => name(one, "#a")), name("D"), title]} />);
    const places = [...document.querySelectorAll('nav[aria-label="Breadcrumb"] > ol > li')];
    expect(places.map((li) => li.textContent)).toEqual(["C", "A", "", "D", "New berth"]);
    expect(places[0]).toHaveClass("hidden", `${NO_NAV}flex`);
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
    expect(document.body.innerHTML).not.toContain("/shell:");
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
    expect(arrow).toHaveClass("-rotate-90");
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
    expect(place).toHaveClass("sm:ps-8", "focus-ring-inside");
    // The places go as a whole when the navigation folds, so nothing in them folds.
    expect(place.innerHTML).not.toContain("nav-folded");
    expect(places()).toHaveClass("sm:group-data-[nav-folded=true]/shell:hidden", "sm:max-lg:group-data-[nav-folded=auto]/shell:hidden");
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
      for (const link of links) expect(link).not.toHaveClass("sm:ps-8");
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
