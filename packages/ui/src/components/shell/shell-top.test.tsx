import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { givePopover } from "../../lib/testing/give-popover";
import { Breadcrumb, Breadcrumbs } from "../breadcrumbs/breadcrumbs";
import { TooltipProvider } from "../tooltip/tooltip";
import { Shell, ShellBar, ShellBrand, ShellMain, ShellNav, ShellNavFooter, ShellNavGroup, ShellNavItem, ShellNavSection, type ShellProps } from "./shell";

/* jsdom lays nothing out. So the row is given a width in places: each place and section takes one, and so does "More".
   What a real browser measures is checked in screenshots/shell-top.spec.ts. */
let room = 99;
/** The width of the row changes, or a part's: what hears of sizes is told. */
let resized: () => void = () => {};
let phone = false;
let turned: () => void = () => {};

const inRow = (el: Element) => !el.closest("[data-8gn1-popover-content]") && !el.closest("[data-8gn1-shell-over]") && !el.hasAttribute("data-8gn1-shell-over");
const real = { matchMedia: window.matchMedia };

beforeEach(() => {
  room = 99;
  phone = false;
  const listeners = new Set<() => void>();
  window.matchMedia = ((query: string) => ({
    media: query,
    get matches() {
      return phone && query === "(max-width: 639.98px)";
    },
    addEventListener: (_: string, fn: () => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
  })) as unknown as typeof window.matchMedia;
  turned = () => act(() => listeners.forEach((fn) => fn()));
  const sizes = new Set<() => void>();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private tell: () => void) {}
      observe() {
        sizes.add(this.tell);
      }
      unobserve() {}
      disconnect() {
        sizes.delete(this.tell);
      }
    },
  );
  resized = () => act(() => sizes.forEach((fn) => fn()));
  vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(function (this: Element) {
    return this.matches("[data-8gn1-shell-nav]") ? room * 100 : 0;
  });
  vi.spyOn(Element.prototype, "scrollWidth", "get").mockImplementation(function (this: Element) {
    if (!this.matches("[data-8gn1-shell-nav]")) return 0;
    const places = [...this.querySelectorAll("[data-8gn1-shell-entry]")].filter(inRow).length;
    return places * 100 + (this.hasAttribute("data-more") ? 100 : 0);
  });
});
afterEach(() => {
  window.matchMedia = real.matchMedia;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const NAMES = ["Today", "Berths", "Arrivals", "Tides", "Tasks"];
type Props = Omit<ShellProps, "children"> & { places?: string[]; current?: string; children?: React.ReactNode };
function Frame({ places = NAMES, current, children, ...props }: Props) {
  return (
    <TooltipProvider>
      <Shell nav="top" data-testid="shell" {...props}>
        <ShellNav label="Main">
          <ShellBrand name="Harbour" href="#home" />
          {children ??
            places.map((name) => (
              <ShellNavItem key={name} href={`#${name}`} icon={<svg data-testid={`icon-${name}`} />} current={name === current}>
                {name}
              </ShellNavItem>
            ))}
          <ShellNavFooter>
            <ShellNavItem href="#account" icon={<svg data-testid="face" />}>
              Mara Lindholm
            </ShellNavItem>
          </ShellNavFooter>
        </ShellNav>
        <ShellBar>
          <Breadcrumbs>
            <Breadcrumb current>Today</Breadcrumb>
          </Breadcrumbs>
        </ShellBar>
        <ShellMain>Page</ShellMain>
      </Shell>
    </TooltipProvider>
  );
}

const nav = () => screen.getByRole("navigation", { name: "Main" });
const link = (name: string) => within(nav()).getByRole("link", { name, hidden: true });
/** The places and sections that are seen in the row, in order. */
const row = () =>
  [...nav().querySelectorAll("[data-8gn1-shell-entry]")]
    .filter(inRow)
    .map((el) => (el.matches("a") ? el : el.querySelector("button"))!.textContent);
const more = () => nav().querySelector<HTMLButtonElement>("[data-8gn1-shell-more]")!;
const hasMore = () => nav().hasAttribute("data-more");
const panel = () => nav().querySelector<HTMLElement>("[data-8gn1-shell-more-panel]");
const inPanel = () => [...panel()!.querySelectorAll("a, button")].map((el) => el.textContent);
const openMore = async () => {
  await userEvent.click(more());
};

describe("the top frame", () => {
  beforeEach(givePopover);

  it("says its frame, is never folded and has no button that folds", () => {
    render(<Frame navFolded />);
    const shell = screen.getByTestId("shell");
    expect(shell).toHaveAttribute("data-8gn1-shell", "nav=top");
    expect(shell).toHaveAttribute("data-nav-folded", "false");
    expect(screen.queryByRole("button", { name: "Fold the navigation" })).toBeNull();
    expect(shell).toHaveClass("sm:grid-rows-[auto_auto_minmax(0,1fr)]");
  });

  it("draws no icon on a place, and keeps the one in the foot", () => {
    render(<Frame />);
    expect(screen.queryByTestId("icon-Today")).toBeNull();
    expect(screen.getByTestId("face")).toBeInTheDocument();
  });

  it("has no More while everything fits", () => {
    room = 5;
    render(<Frame />);
    expect(hasMore()).toBe(false);
    expect(row()).toEqual(NAMES);
  });

  it("puts what does not fit behind More, from the end, when there is one place too many", () => {
    room = 4;
    render(<Frame />);
    expect(hasMore()).toBe(true);
    expect(row()).toEqual(["Today", "Berths", "Arrivals"]);
    expect(link("Tasks")).toHaveAttribute("data-8gn1-shell-over", "");
    expect(link("Mara Lindholm")).not.toHaveAttribute("data-8gn1-shell-over");
  });

  it("keeps the current place in the row: it changes places with the last one that fits", () => {
    room = 4;
    render(<Frame current="Tasks" />);
    expect(row()).toEqual(["Today", "Berths", "Tasks"]);
  });

  it("when nothing can leave but the current place, keeps it and says the row is squeezed", () => {
    room = 1;
    render(<Frame current="Tides" />);
    expect(row()).toEqual(["Tides"]);
    expect(nav()).toHaveAttribute("data-squeezed", "");
  });

  it("measures again when the current place changes, also one a link marks itself", async () => {
    room = 4;
    const view = render(<Frame current="Today" />);
    expect(row()).toEqual(["Today", "Berths", "Arrivals"]);
    await act(async () => view.rerender(<Frame current="Tasks" />));
    expect(row()).toEqual(["Today", "Berths", "Tasks"]);
    // As a router's link does, on its own, later.
    await act(async () => {
      link("Tasks").removeAttribute("aria-current");
      link("Tides").setAttribute("aria-current", "page");
    });
    expect(row()).toEqual(["Today", "Berths", "Tides"]);
  });

  it("measures again when the window changes, both ways", () => {
    render(<Frame />);
    room = 3;
    resized();
    expect(row()).toEqual(["Today", "Berths"]);
    room = 5;
    resized();
    expect(row()).toEqual(NAMES);
    expect(hasMore()).toBe(false);
  });

  it("measures again when a place comes late", async () => {
    room = 4;
    const view = render(<Frame places={["Today", "Berths"]} />);
    expect(hasMore()).toBe(false);
    await act(async () => view.rerender(<Frame places={["Today", "Berths", "Tides", "Tasks", "Files"]} />));
    expect(row()).toEqual(["Today", "Berths", "Tides"]);
  });

  it("holds in More exactly what has left, in order, under the headings of the groups", async () => {
    room = 2;
    const one = (name: string) => (
      <ShellNavItem key={name} href={`#${name}`}>
        {name}
      </ShellNavItem>
    );
    render(
      <Frame>
        {one("Today")}
        {one("Berths")}
        <ShellNavGroup label="Work">
          {one("Tides")}
          {one("Tasks")}
        </ShellNavGroup>
      </Frame>,
    );
    await openMore();
    expect(inPanel()).toEqual(["Berths", "Tides", "Tasks"]);
    const work = within(panel()!).getByRole("group", { name: "Work" });
    expect(within(work).getAllByRole("link").map((el) => el.textContent)).toEqual(["Tides", "Tasks"]);
    // All of the group has left the row, so its line goes too.
    expect(nav().querySelector("[data-8gn1-shell-nav-group]")).toHaveAttribute("data-8gn1-shell-over", "");
  });

  it("says More in your words, stands before the account, and says a group's name once", async () => {
    room = 1;
    render(
      <Frame moreLabel="Mehr">
        <ShellNavItem href="#today">Today</ShellNavItem>
        <ShellNavGroup label="Work">
          <ShellNavItem href="#tides">Tides</ShellNavItem>
        </ShellNavGroup>
      </Frame>,
    );
    await userEvent.click(within(nav()).getByRole("button", { name: "Mehr" }));
    expect(screen.getByRole("group", { name: "Mehr" })).toBe(panel());
    expect(more().compareDocumentPosition(link("Mara Lindholm")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const work = within(panel()!).getByRole("group", { name: "Work" });
    expect(within(work).getByText("Work").closest("[aria-hidden]")).toHaveAttribute("aria-hidden", "true");
  });

  it("opens More as a named group with the focus on it, and Escape gives the focus back", async () => {
    room = 4;
    render(<Frame />);
    await openMore();
    const group = screen.getByRole("group", { name: "More" });
    expect(group).toBe(panel());
    expect(group).toHaveFocus();
    expect(more()).not.toHaveAttribute("aria-haspopup");
    expect(more()).toHaveAttribute("aria-expanded", "true");
    await userEvent.tab();
    expect(within(group).getByRole("link", { name: "Tides" })).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(more()).toHaveFocus();
    expect(more()).toHaveAttribute("aria-expanded", "false");
  });

  it("closes More when a place in it is chosen, also when a router has taken the press", async () => {
    room = 4;
    function App() {
      const [at, setAt] = React.useState("Today");
      return (
        <Frame>
          {NAMES.map((name) => (
            <ShellNavItem
              key={name}
              href={`#${name}`}
              current={at === name}
              onClick={(event) => {
                event.preventDefault();
                setAt(name);
              }}
            >
              {name}
            </ShellNavItem>
          ))}
        </Frame>
      );
    }
    render(<App />);
    await openMore();
    await userEvent.click(within(panel()!).getByRole("link", { name: "Tasks" }));
    expect(more()).toHaveAttribute("aria-expanded", "false");
    expect(more()).toHaveFocus();
    expect(row()).toEqual(["Today", "Berths", "Tasks"]);
    expect(within(nav()).getAllByRole("link", { name: "Tasks" })).toHaveLength(1);
  });

  it("keeps More open for a place that opens something of its own", async () => {
    room = 1;
    render(
      <Frame>
        <ShellNavItem href="#today">Today</ShellNavItem>
        <ShellNavItem asChild>
          <button type="button" aria-haspopup="menu">
            Change harbour
          </button>
        </ShellNavItem>
      </Frame>,
    );
    await openMore();
    await userEvent.click(within(panel()!).getByRole("button", { name: "Change harbour" }));
    expect(more()).toHaveAttribute("aria-expanded", "true");
  });

  it("closes More for a place that opens a dialog", async () => {
    room = 1;
    render(
      <Frame>
        <ShellNavItem href="#today">Today</ShellNavItem>
        <ShellNavItem asChild>
          <button type="button" aria-haspopup="dialog">
            Settings
          </button>
        </ShellNavItem>
      </Frame>,
    );
    await openMore();
    await userEvent.click(within(panel()!).getByRole("button", { name: "Settings" }));
    expect(more()).toHaveAttribute("aria-expanded", "false");
  });

  it("keeps your ref and your id on the place in the row, and gives the copy neither", async () => {
    room = 1;
    const ref = React.createRef<HTMLAnchorElement>();
    render(
      <Frame>
        <ShellNavItem href="#today">Today</ShellNavItem>
        <ShellNavItem asChild>
          <a href="#tides" id="tides" ref={ref}>
            Tides
          </a>
        </ShellNavItem>
      </Frame>,
    );
    await openMore();
    expect(document.querySelectorAll("#tides")).toHaveLength(1);
    // The one in the row, unseen.
    expect(ref.current).toBe(nav().querySelector('a[href="#tides"][data-8gn1-shell-over]'));
  });

  it("moves the focus to More when what has it leaves the row, and back into the row when More goes", () => {
    render(<Frame />);
    act(() => link("Tasks").focus());
    room = 4;
    resized();
    expect(more()).toHaveFocus();
    room = 5;
    resized();
    expect(link("Tasks")).toHaveFocus();
  });

  it("closes an open More when all fit again", async () => {
    room = 4;
    render(<Frame />);
    await openMore();
    room = 5;
    resized();
    expect(panel()).toBeNull();
    room = 4;
    resized();
    expect(more()).toHaveAttribute("aria-expanded", "false");
  });

  it("keeps the focus in More when the app takes away the place that has it", async () => {
    room = 3;
    const view = render(<Frame />);
    await openMore();
    act(() => within(panel()!).getByRole("link", { name: "Tasks" }).focus());
    await act(async () => view.rerender(<Frame places={["Today", "Berths", "Arrivals", "Tides"]} />));
    expect(inPanel()).toEqual(["Arrivals", "Tides"]);
    expect(panel()).toHaveFocus();
  });

  it("closes More when all fit again, also when the focus had gone from it", async () => {
    room = 3;
    render(<Frame />);
    await openMore();
    act(() => (document.activeElement as HTMLElement).blur());
    room = 5;
    resized();
    room = 3;
    resized();
    expect(more()).toHaveAttribute("aria-expanded", "false");
  });

  it("works under StrictMode", async () => {
    room = 4;
    render(
      <React.StrictMode>
        <Frame />
      </React.StrictMode>,
    );
    await openMore();
    expect(inPanel()).toEqual(["Tides", "Tasks"]);
  });

  it("takes what you have put around a place out of the row with it, when it holds nothing else", () => {
    room = 2;
    render(
      <Frame>
        <ShellNavItem href="#today">Today</ShellNavItem>
        <div data-testid="alone">
          <span>
            <ShellNavItem href="#tides">Tides</ShellNavItem>
          </span>
        </div>
        <div data-testid="shared">
          <ShellNavItem href="#tasks">Tasks</ShellNavItem>
          <button type="button">Add</button>
        </div>
      </Frame>,
    );
    expect(screen.getByTestId("alone")).toHaveAttribute("data-8gn1-shell-over", "");
    expect(screen.getByTestId("shared")).not.toHaveAttribute("data-8gn1-shell-over");
    room = 5;
    resized();
    expect(screen.getByTestId("alone")).not.toHaveAttribute("data-8gn1-shell-over");
  });

  it("takes an element of yours out when all the places in it have left, and a group only when nothing of yours is in it", () => {
    room = 1;
    const two = [<ShellNavItem key="a" href="#a">A</ShellNavItem>, <ShellNavItem key="b" href="#b">B</ShellNavItem>];
    render(
      <Frame>
        <ShellNavItem href="#today">Today</ShellNavItem>
        <div data-testid="both">{two}</div>
        <ShellNavGroup label="Work" data-testid="empty">
          <div>{two}</div>
        </ShellNavGroup>
        <ShellNavGroup label="Teams" data-testid="kept">
          {two}
          <button type="button">Add a team</button>
        </ShellNavGroup>
      </Frame>,
    );
    expect(screen.getByTestId("both")).toHaveAttribute("data-8gn1-shell-over", "");
    expect(screen.getByTestId("empty")).toHaveAttribute("data-8gn1-shell-over", "");
    expect(screen.getByTestId("kept")).not.toHaveAttribute("data-8gn1-shell-over");
  });

  it("leaves what you put in the row in the row", () => {
    room = 1;
    render(
      <Frame>
        <ShellNavItem href="#today">Today</ShellNavItem>
        <button type="button">Search</button>
        <ShellNavItem href="#tides">Tides</ShellNavItem>
      </Frame>,
    );
    expect(screen.getByRole("button", { name: "Search" })).not.toHaveAttribute("data-8gn1-shell-over");
  });
});

describe("a section in the top frame", () => {
  beforeEach(givePopover);
  const places = (
    <>
      <ShellNavItem href="#today">Today</ShellNavItem>
      <ShellNavItem href="#berths">Berths</ShellNavItem>
      <ShellNavSection label="Harbours">
        <ShellNavItem href="#north">North</ShellNavItem>
        <ShellNavItem href="#south">South</ShellNavItem>
      </ShellNavSection>
      <ShellNavItem href="#tides">Tides</ShellNavItem>
    </>
  );
  const button = () => within(nav()).getByRole("button", { name: "Harbours" });
  /** jsdom draws what CSS hides, and the places are also under the section's name, unseen. So ask the panel. */
  const sectionPanel = () => nav().querySelector<HTMLElement>("[data-8gn1-shell-nav-section] [data-8gn1-popover-content]");

  it("opens a small panel under its name, and does not say it opened in place", async () => {
    const said = vi.fn();
    render(
      <Frame>
        <ShellNavSection label="Harbours" onOpenChange={said}>
          <ShellNavItem href="#north">North</ShellNavItem>
          <ShellNavItem href="#south">South</ShellNavItem>
        </ShellNavSection>
      </Frame>,
    );
    expect(button()).not.toHaveAttribute("aria-controls");
    expect(sectionPanel()).toBeNull();
    await userEvent.click(button());
    expect(sectionPanel()).toHaveAccessibleName("Harbours");
    expect(said).not.toHaveBeenCalled();
    await userEvent.click(within(sectionPanel()!).getByRole("link", { name: "North" }));
    expect(button()).toHaveFocus();
  });

  it("stands in More as a heading with its places under it", async () => {
    room = 3;
    render(<Frame>{places}</Frame>);
    expect(row()).toEqual(["Today", "Berths"]);
    await openMore();
    const group = within(panel()!).getByRole("group", { name: "Harbours" });
    expect(within(group).getAllByRole("link").map((el) => el.textContent)).toEqual(["North", "South"]);
    expect(inPanel()).toEqual(["North", "South", "Tides"]);
    await userEvent.click(within(group).getByRole("link", { name: "South" }));
    expect(more()).toHaveAttribute("aria-expanded", "false");
  });

  it("stays in the row when the current place is in it", async () => {
    room = 3;
    render(
      <Frame>
        <ShellNavItem href="#today">Today</ShellNavItem>
        <ShellNavItem href="#berths">Berths</ShellNavItem>
        <ShellNavSection label="Harbours">
          <ShellNavItem href="#north" current>
            North
          </ShellNavItem>
          <ShellNavItem href="#south">South</ShellNavItem>
        </ShellNavSection>
        <ShellNavItem href="#tides">Tides</ShellNavItem>
      </Frame>,
    );
    expect(row()).toEqual(["Today", "Harbours"]);
  });

  it("closes its panel when it leaves the row, also when the focus had gone from it", async () => {
    render(<Frame>{places}</Frame>);
    await userEvent.click(button());
    act(() => (document.activeElement as HTMLElement).blur());
    room = 3;
    resized();
    expect(sectionPanel()).toBeNull();
    room = 5;
    resized();
    expect(sectionPanel()).toBeNull();
  });

  it("closes its panel when it leaves the row, and does not open it again when it comes back", async () => {
    render(<Frame>{places}</Frame>);
    await userEvent.click(button());
    room = 3;
    resized();
    expect(sectionPanel()).toBeNull();
    expect(more()).toHaveFocus();
    room = 5;
    resized();
    expect(button()).toHaveAttribute("aria-expanded", "false");
  });
});

describe("the top frame on a phone", () => {
  beforeEach(givePopover);

  it("has no More, marks nothing, and draws the places with their icons", () => {
    phone = true;
    room = 2;
    render(<Frame />);
    expect(more()).toBeNull();
    expect(nav().querySelector("[data-8gn1-shell-over]")).toBeNull();
    expect(screen.getByTestId("icon-Today")).toBeInTheDocument();
  });

  it("takes the marks away when the window becomes a phone, and measures again after", () => {
    room = 4;
    render(<Frame />);
    expect(hasMore()).toBe(true);
    phone = true;
    turned();
    expect(hasMore()).toBe(false);
    expect(nav().querySelector("[data-8gn1-shell-over]")).toBeNull();
    phone = false;
    turned();
    expect(row()).toEqual(["Today", "Berths", "Arrivals"]);
  });
});
