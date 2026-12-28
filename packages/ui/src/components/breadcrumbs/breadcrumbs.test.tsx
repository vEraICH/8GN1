import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { givePopover } from "../../lib/testing/give-popover";
import { InShellBar } from "../shell/in-shell-bar";
import { TooltipProvider } from "../tooltip/tooltip";
import { Breadcrumb, Breadcrumbs, type BreadcrumbsProps } from "./breadcrumbs";

const PLACES = ["Harbour", "Projects", "North basin", "Quay repairs", "Surveys", "Mooring rings", "Outer wall"];
const many = (count: number) => Array.from({ length: count }, (_, i) => PLACES[i] ?? `Place ${i + 1}`);
/** A trail of these names. The last one is this page. */
const trail = (names: string[]) =>
  names.map((name, i) =>
    i === names.length - 1 ? (
      <Breadcrumb key={name} current>
        {name}
      </Breadcrumb>
    ) : (
      <Breadcrumb key={name} href={`#${i}`}>
        {name}
      </Breadcrumb>
    ),
  );
const draw = (children: React.ReactNode, props?: BreadcrumbsProps) =>
  render(
    <TooltipProvider>
      <Breadcrumbs {...props}>{children}</Breadcrumbs>
      <button type="button">Elsewhere</button>
    </TooltipProvider>,
  );

const nav = () => screen.getByRole("navigation");
const inRow = () => [...nav().querySelectorAll(":scope > ol > li")].map((li) => li.textContent || li.querySelector("button")?.getAttribute("aria-label"));
const dots = () => screen.getByRole("button", { name: "More places" });
const panel = () => screen.queryByRole("dialog", { name: "More places", hidden: true });
const inPanel = () => within(panel()!).getAllByRole("listitem", { hidden: true }).map((li) => li.textContent);
const closed = () => waitFor(() => expect(panel()).toBeNull());
const tip = () => screen.queryAllByRole("tooltip", { hidden: true }).find((el) => el.dataset.state !== "closed") ?? null;

/** jsdom lays nothing out. This says of every name with these words that it is wider than its room. */
let cut: string[] = [];
beforeEach(() => {
  cut = [];
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(100);
  vi.spyOn(Element.prototype, "scrollWidth", "get").mockImplementation(function (this: Element) {
    return cut.includes(this.textContent ?? "") ? 300 : 100;
  });
});
afterEach(() => void vi.restoreAllMocks());

describe("Breadcrumbs", () => {
  it("is a navigation with a name, and takes another name", () => {
    draw(trail(many(3)));
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toHaveAttribute("data-8gn1-breadcrumbs", "");
    draw(trail(many(3)), { label: "Fil d’Ariane" });
    expect(screen.getByRole("navigation", { name: "Fil d’Ariane" })).toBeInTheDocument();
  });

  it("keeps the caller's own attributes, classes and ref", () => {
    const ref = React.createRef<HTMLElement>();
    draw(trail(many(2)), { id: "trail", className: "mt-2", ref } as BreadcrumbsProps);
    expect(nav()).toHaveAttribute("id", "trail");
    expect(nav()).toHaveClass("mt-2", "text-body");
    expect(ref.current).toBe(nav());
  });

  it("draws nothing without a name", () => {
    draw(null);
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it.each([
    [1, ["Harbour"]],
    [2, ["Harbour", "Projects"]],
    [4, ["Harbour", "Projects", "North basin", "Quay repairs"]],
    [5, ["Harbour", "More places", "Quay repairs", "Surveys"]],
    [20, ["Harbour", "More places", "Place 19", "Place 20"]],
  ])("of %i names the row shows %j", (count, shown) => {
    draw(trail(many(count)));
    expect(inRow()).toEqual(shown);
  });

  it("puts a separator before every name but the first, and it is not read out", () => {
    draw(trail(many(5)));
    const items = [...nav().querySelectorAll(":scope > ol > li")];
    expect(items.map((li) => li.querySelectorAll(":scope > svg").length)).toEqual([0, 1, 1, 1]);
    for (const svg of nav().querySelectorAll("svg")) expect(svg).toHaveAttribute("aria-hidden", "true");
    for (const li of items.slice(1)) expect(li.firstElementChild).toHaveClass("rtl:-scale-x-100");
  });

  it("counts names in a fragment and from a list one by one, and no empty ones", () => {
    draw(
      <>
        <Breadcrumb href="#a">A</Breadcrumb> {false}
        <>
          {["B", "C"].map((name) => (
            <Breadcrumb key={name} href="#b">
              {name}
            </Breadcrumb>
          ))}
        </>
        <>
          {["B", "C"].map((name) => (
            <Breadcrumb key={name} href="#b">
              {`${name} again`}
            </Breadcrumb>
          ))}
        </>
        {null}
        <Breadcrumb current>D</Breadcrumb>
      </>,
    );
    expect(inRow()).toEqual(["A", "More places", "C again", "D"]);
  });

  it("starts every name from a least, the title from the most, and shares what is left", () => {
    draw(trail(many(3)));
    expect(nav()).toHaveClass("min-w-0");
    // It takes no room from what is beside it or below it.
    expect(nav().className).not.toMatch(/grow|flex-1|w-full/);
    expect(nav().firstElementChild).toHaveClass("max-sm:flex-wrap");
    const items = [...nav().querySelectorAll("li")];
    expect(items.map((li) => [...li.classList].find((name) => name.startsWith("sm:basis-")))).toEqual(["sm:basis-10", "sm:basis-14", "sm:basis-24"]);
    // All grow by the same, and none past its own words: a short name is whole first.
    for (const li of items) expect(li).toHaveClass("min-w-0", "sm:grow", "sm:max-w-max");
    // The title gives nothing up before the links do.
    expect(items.map((li) => li.classList.contains("sm:shrink-0"))).toEqual([false, false, true]);
  });

  it("never lets the dots shrink, or the next separator would lie on them", () => {
    draw(trail(many(5)));
    const items = [...nav().querySelectorAll(":scope > ol > li")];
    expect(items.map((li) => li.classList.contains("shrink-0"))).toEqual([false, true, false, false]);
    expect(items[1]).toContainElement(dots());
  });
});

describe("Breadcrumb", () => {
  it("is a link with an address, and plain text without one", () => {
    draw([
      <Breadcrumb key="a" href="#harbour">
        Harbour
      </Breadcrumb>,
      <Breadcrumb key="b">Projects</Breadcrumb>,
      <Breadcrumb key="c" current>
        Active
      </Breadcrumb>,
    ]);
    const link = screen.getByRole("link", { name: "Harbour" });
    expect(link).toHaveAttribute("href", "#harbour");
    expect(link).toHaveClass("role-subtle", "underline", "focus-ring");
    expect(link).not.toHaveAttribute("aria-current");
    const plain = screen.getByText("Projects");
    expect(plain.tagName).toBe("SPAN");
    expect(plain).toHaveClass("role-subtle");
    expect(plain).not.toHaveClass("underline");
    expect(plain).not.toHaveAttribute("aria-current");
    for (const name of nav().querySelectorAll("li > :last-child")) expect(name).toHaveAttribute("data-8gn1-breadcrumb", "");
  });

  it("gives the caller the link, and is as tall as a finger needs on a phone", () => {
    const ref = React.createRef<HTMLAnchorElement>();
    draw(
      <Breadcrumb href="#a" ref={ref}>
        Harbour
      </Breadcrumb>,
    );
    const link = screen.getByRole("link", { name: "Harbour" });
    expect(ref.current).toBe(link);
    // 22 pixels of text and 2.5 steps on both sides: 44 in a comfortable region. The margin takes it back.
    expect(link).toHaveClass("max-sm:py-2.5", "max-sm:-my-2.5");
  });

  it.each([
    ["with nothing else", <Breadcrumb current>Active</Breadcrumb>],
    ["with an address", <Breadcrumb current href="#active">Active</Breadcrumb>],
    ["with your own link", <Breadcrumb current asChild><a href="#active">Active</a></Breadcrumb>],
  ])("that is current is never a link: %s", (_, last) => {
    draw(last);
    expect(screen.queryByRole("link")).toBeNull();
    const here = screen.getByText("Active");
    expect(here).toHaveAttribute("aria-current", "page");
    expect(here).toHaveClass("role-default");
    expect(here).not.toHaveAttribute("href");
    expect(here).not.toHaveClass("underline");
  });

  it("puts its look on your own link with asChild, and keeps its ref, its classes and both handlers", async () => {
    const [ref, own] = [React.createRef<HTMLAnchorElement>(), React.createRef<HTMLAnchorElement>()];
    const heard: string[] = [];
    draw(
      <Breadcrumb asChild ref={ref} title="Up" className="ours" onClick={() => heard.push("ours")}>
        <a href="#projects" ref={own} className="mine" onClick={() => heard.push("mine")}>
          Projects
        </a>
      </Breadcrumb>,
    );
    const link = screen.getByRole("link", { name: "Projects" });
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(link).toHaveClass("mine", "ours", "role-subtle", "underline", "truncate");
    expect(link).toHaveAttribute("data-8gn1-breadcrumb", "");
    expect(link).toHaveAttribute("title", "Up");
    expect(ref.current).toBe(link);
    expect(own.current).toBe(link);
    await userEvent.click(link);
    expect(heard).toEqual(["mine", "ours"]);
  });

  it("says so when it stands alone", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Breadcrumb href="#a">A</Breadcrumb>)).toThrow("<Breadcrumb> must be inside <Breadcrumbs>.");
  });

  it("writes no size of its own", () => {
    draw(trail(many(4)));
    for (const el of [nav(), ...nav().querySelectorAll("*")]) expect(el.getAttribute("class") ?? "").not.toMatch(/\[\d|text-(xs|sm|muted-)|rounded-\[/);
  });
});

/** Lays the row out as a browser does, as far as `Breadcrumbs` asks: ten pixels a letter, and each name's least from its
 *  classes. `at` gives the row another width, and tells whoever watches it. With `fit` it stands in a box that is only as
 *  wide as what is in it. */
function rowOf(start: number, { phone = false, fit = false } = {}) {
  let room = start;
  let letter = 10;
  const watching = new Map<Element, () => void>();
  const [SEPARATOR, DOTS] = [17, 40];
  const words = (el: Element) => (el.textContent ?? "").length * letter;
  const least = (li: Element) => Number(/sm:basis-(\d+)/.exec(li.className)?.[1] ?? 0) * 3.75;
  const isPlace = (el: Element) => el.tagName === "LI" && !!el.closest("[data-8gn1-breadcrumbs]");
  const before = (li: Element) => (li.previousElementSibling ? SEPARATOR : 0);
  const starts = (li: Element) => (least(li) ? Math.min(least(li), words(li) + before(li)) : DOTS);
  const widthOf = (li: Element) => {
    const all = [...li.parentElement!.children];
    const over = Math.max(0, all.reduce((sum, one) => sum + starts(one), 0) - widthOfRow(li.parentElement!));
    const giving = all.filter((one) => least(one) && one !== all.at(-1));
    return giving.includes(li) ? Math.max(0, starts(li) - over / giving.length) : starts(li);
  };
  const widthOfRow = (ol: Element) => {
    if (!fit) return room;
    const all = [...ol.children].reduce((sum, li) => sum + (least(li) ? words(li) + before(li) : DOTS), 0);
    const beside = [...ol.parentElement!.children].map((el) => parseFloat((el as HTMLElement).style.width) || 0);
    return Math.min(room, Math.max(all, ...beside));
  };
  const style = window.getComputedStyle.bind(window);
  vi.spyOn(window, "getComputedStyle").mockImplementation((el, pseudo) => {
    const own = style(el, pseudo);
    const said: Record<string, string> = el.tagName === "OL" ? { flexWrap: phone ? "wrap" : "nowrap" } : isPlace(el) ? { flexBasis: least(el) ? `${least(el)}px` : "auto" } : {};
    return new Proxy(own, {
      get: (_, key) => {
        const value = said[key as string] ?? Reflect.get(own, key, own);
        return typeof value === "function" ? value.bind(own) : value;
      },
    });
  });
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    return { width: this.tagName === "OL" ? widthOfRow(this) : isPlace(this) ? widthOf(this) : 0 } as DOMRect;
  });
  vi.spyOn(Element.prototype, "scrollWidth", "get").mockImplementation(function (this: Element) {
    return words(this);
  });
  vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(function (this: Element) {
    const li = this.closest("li");
    return li ? Math.min(words(this), widthOf(li) - before(li)) : 0;
  });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      private own: Element[] = [];
      constructor(private tell: () => void) {}
      observe(el: Element) {
        this.own.push(el);
        watching.set(el, this.tell);
      }
      disconnect() {
        for (const el of this.own) if (watching.get(el) === this.tell) watching.delete(el);
      }
    },
  );
  return {
    at: (width: number, onPhone = false) => {
      room = width;
      phone = onPhone;
      act(() => [...watching].forEach(([el, tell]) => el.tagName === "OL" && tell()));
    },
    /** A place in the row has another width now. */
    changed: (place: Element) => act(() => watching.get(place)?.()),
    letters: (width: number) => void (letter = width),
  };
}

describe("a row with too little room", () => {
  afterEach(() => void vi.unstubAllGlobals());
  const four = ["Harbour", "Projects", "Quay repairs", "Outer wall"];

  // What the row needs for four, three, two names and the title alone: 232.5, 220, 167.5 and 130.
  it.each([
    [233, four],
    [221, ["Harbour", "More places", "Quay repairs", "Outer wall"]],
    [170, ["Harbour", "More places", "Outer wall"]],
    [140, ["More places", "Outer wall"]],
    [20, ["More places", "Outer wall"]],
  ])("in %i pixels shows %j: from the front, but the first name last, and never the title", (width, shown) => {
    rowOf(width);
    draw(trail(four));
    expect(inRow()).toEqual(shown);
  });

  it("goes on from the names that are behind the dots already, and keeps their order in the panel", async () => {
    givePopover();
    rowOf(140);
    draw(trail(many(6)));
    expect(inRow()).toEqual(["More places", "Mooring rings"]);
    await userEvent.click(dots());
    expect(inPanel()).toEqual(many(5));
  });

  it("hides nothing for a short name that fits without its least", () => {
    rowOf(110);
    draw(trail(["QA", "HR", "OK"]));
    expect(inRow()).toEqual(["QA", "HR", "OK"]);
  });

  it("settles: every width shows the same names, narrower and wider again, with one change at most", async () => {
    const row = rowOf(260);
    draw(trail(four));
    const changes = vi.fn();
    const watch = new MutationObserver(changes);
    watch.observe(nav().firstElementChild!, { childList: true });
    const seen = new Map<number, string>();
    for (let width = 260; width >= 120; width--) {
      row.at(width);
      seen.set(width, inRow().join());
    }
    await act(async () => {});
    changes.mockClear();
    for (let width = 120; width <= 260; width++) {
      row.at(width);
      expect(inRow().join(), `${width}`).toBe(seen.get(width));
      await Promise.resolve();
    }
    expect(new Set(seen.values()).size).toBe(4);
    expect(changes.mock.calls.length).toBe(3);
    watch.disconnect();
  });

  it("never hides a name on a phone, where the row has a second line", () => {
    rowOf(100, { phone: true });
    draw(trail(four));
    expect(inRow()).toEqual(four);
  });

  it("never hides the step back of a short trail", () => {
    rowOf(140);
    const drawn = vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
    const page = (
      <TooltipProvider>
        <InShellBar.Provider value={true}>
          <Breadcrumbs>{trail(four)}</Breadcrumbs>
        </InShellBar.Provider>
      </TooltipProvider>
    );
    const { unmount } = render(page);
    expect(inRow()).toEqual(four);
    unmount();
    drawn.mockReturnValue([] as unknown as DOMRectList); // The arrow is not drawn: the trail is not short.
    render(page);
    // The first place is the copy for the short trail, which is not drawn in this one.
    expect(inRow()).toEqual(["Quay repairs", "More places", "Outer wall"]);
    expect(nav().querySelector("li")).toHaveClass("hidden");
  });

  it("gives the focus to the dots when the name that has it goes behind them", () => {
    const row = rowOf(260);
    // As a browser does it: a thing with the focus says that the focus leaves while it is taken out of the page.
    const remove = Node.prototype.removeChild;
    vi.spyOn(Node.prototype, "removeChild").mockImplementation(function <T extends Node>(this: Node, child: T) {
      const el = document.activeElement;
      if (el instanceof HTMLElement && child.contains(el)) el.blur();
      return remove.call(this, child) as T;
    });
    draw(trail(four));
    const [first, second] = screen.getAllByRole("link");
    act(() => second!.focus());
    row.at(225);
    expect(dots()).toHaveFocus();
    act(() => first!.focus());
    row.at(170);
    expect(first).toHaveFocus();
    row.at(140);
    expect(dots()).toHaveFocus();
  });

  it("gives the focus to the first link when the dots that have it go away, on a phone turned upright", () => {
    const row = rowOf(170);
    draw(trail(four));
    act(() => dots().focus());
    row.at(160, true);
    expect(inRow()).toEqual(four);
    expect(screen.getAllByRole("link")[0]).toHaveFocus();
  });

  it("takes no focus that was elsewhere", () => {
    const row = rowOf(260);
    draw(trail(four));
    act(() => screen.getByText("Elsewhere").focus());
    row.at(140);
    expect(screen.getByText("Elsewhere")).toHaveFocus();
  });

  it("keeps the dots while the focus is on them or in their panel, and shows the names when it has left", async () => {
    givePopover();
    const row = rowOf(140);
    draw(trail(four));
    await userEvent.click(dots());
    row.at(400);
    expect(inPanel()).toEqual(four.slice(0, 3));
    // The panel closes: the focus is nowhere for a moment, and then on the dots.
    const inside = within(panel()!).getAllByRole("link", { hidden: true })[0]!;
    act(() => inside.focus());
    act(() => inside.blur());
    expect(inPanel()).toEqual(four.slice(0, 3));
    act(() => inside.focus());
    await act(() => new Promise((done) => setTimeout(done, 5)));
    expect(inPanel()).toEqual(four.slice(0, 3));
    await userEvent.keyboard("{Escape}");
    await closed();
    expect(dots()).toHaveFocus();
    act(() => screen.getByText("Elsewhere").focus());
    await waitFor(() => expect(inRow()).toEqual(four));
    expect(screen.getByText("Elsewhere")).toHaveFocus();
  });

  it("shows the names again when the panel has closed and the focus is nowhere", async () => {
    givePopover();
    const row = rowOf(140);
    draw(trail(four));
    await userEvent.click(dots());
    act(() => within(panel()!).getAllByRole("link", { hidden: true })[0]!.focus());
    row.at(400);
    expect(inRow()).toHaveLength(2);
    act(() => (document.activeElement as HTMLElement).blur());
    await waitFor(() => expect(inRow()).toEqual(four));
  });

  it("gets its names back in a box that is only as wide as what is in it", () => {
    const row = rowOf(900, { fit: true });
    draw(trail(four));
    expect(inRow()).toEqual(four);
    for (const narrow of [225, 170, 140]) {
      row.at(narrow);
      expect(inRow()).toContain("More places");
      row.at(900);
      expect(inRow()).toEqual(four);
    }
    // What asks for the room is nothing to see or to hear, and asks for none while no name is hidden.
    const wish = nav().lastElementChild as HTMLElement;
    expect(wish).toHaveAttribute("aria-hidden", "true");
    expect(wish).toBeEmptyDOMElement();
    expect(wish).toHaveClass("max-w-full");
    expect(wish.style.width).toBe("");
  });

  it("measures before the browser paints", () => {
    rowOf(170);
    const page = document.body.appendChild(document.createElement("div"));
    const root = createRoot(page);
    // Without `act`, which would also do what comes after the paint.
    const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
    const was = env.IS_REACT_ACT_ENVIRONMENT;
    env.IS_REACT_ACT_ENVIRONMENT = false;
    flushSync(() =>
      root.render(
        <TooltipProvider>
          <Breadcrumbs>{trail(four)}</Breadcrumbs>
        </TooltipProvider>,
      ),
    );
    const first = inRow();
    flushSync(() => root.unmount());
    env.IS_REACT_ACT_ENVIRONMENT = was;
    page.remove();
    expect(first).toEqual(["Harbour", "More places", "Outer wall"]);
  });

  it("measures again when a name gets its words later, in a part of the app's own", () => {
    let come: (words: string) => void = () => {};
    const Late = () => {
      const [words, set] = React.useState("…");
      come = set;
      return <>{words}</>;
    };
    const row = rowOf(150);
    draw(
      <>
        <Breadcrumb href="#a">Q</Breadcrumb>
        <Breadcrumb href="#b">
          <Late />
        </Breadcrumb>
        <Breadcrumb current>Outer wall</Breadcrumb>
      </>,
    );
    expect(inRow()).toEqual(["Q", "…", "Outer wall"]);
    act(() => come("Projects"));
    row.changed(nav().querySelectorAll("li")[1]!);
    expect(inRow()).toEqual(["Q", "More places", "Outer wall"]);
  });

  it("starts as the server drew it, with every name, and React finds no difference", () => {
    const page = (
      <TooltipProvider>
        <Breadcrumbs>{trail(four)}</Breadcrumbs>
      </TooltipProvider>
    );
    vi.spyOn(console, "error").mockImplementation(() => {}); // React 18 speaks of layout effects, because there is a window here.
    const container = document.body.appendChild(document.createElement("div"));
    container.innerHTML = renderToString(page);
    expect(inRow()).toEqual(four);
    rowOf(170);
    const onRecoverableError = vi.fn();
    render(page, { container, hydrate: true, onRecoverableError });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(inRow()).toEqual(["Harbour", "More places", "Outer wall"]);
  });

  it("measures again when the names change under the same title", () => {
    rowOf(150);
    const page = (names: string[]) => (
      <TooltipProvider>
        <Breadcrumbs>
          {names.map((name, i) => (
            <Breadcrumb key={i} href={`#${i}`}>
              {name}
            </Breadcrumb>
          ))}
          <Breadcrumb current>Outer wall</Breadcrumb>
        </Breadcrumbs>
      </TooltipProvider>
    );
    const { rerender } = render(page(["Harbour", "Projects"]));
    expect(inRow()).toEqual(["More places", "Outer wall"]);
    rerender(page(["Q", "R"]));
    expect(inRow()).toEqual(["Q", "R", "Outer wall"]);
    rerender(page(["Harbour", "Projects"]));
    expect(inRow()).toEqual(["More places", "Outer wall"]);
  });

  it("measures again when a font has come late", () => {
    const fonts = new EventTarget();
    Object.defineProperty(document, "fonts", { configurable: true, value: fonts });
    const row = rowOf(150);
    const { unmount } = draw(trail(["Quay", "Rope", "Wall"]));
    expect(inRow()).toEqual(["Quay", "Rope", "Wall"]);
    row.letters(20);
    act(() => void fonts.dispatchEvent(new Event("loadingdone")));
    expect(inRow()).toEqual(["More places", "Wall"]);
    row.letters(5);
    act(() => void fonts.dispatchEvent(new Event("loadingdone")));
    expect(inRow()).toEqual(["Quay", "Rope", "Wall"]);
    const gone = vi.spyOn(fonts, "removeEventListener");
    unmount();
    expect(gone).toHaveBeenCalledWith("loadingdone", expect.any(Function));
    Reflect.deleteProperty(document, "fonts");
  });
});

describe("a name that is cut", () => {
  const name = "Repairs to the quay and the mooring rings";
  const one = (last?: boolean) => draw(last ? <Breadcrumb current>{name}</Breadcrumb> : <Breadcrumb href="#a">{name}</Breadcrumb>);
  const rest = (el: Element) => {
    fireEvent.pointerMove(el, { pointerType: "mouse" });
    act(() => void vi.advanceTimersByTime(300));
  };
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    act(() => void vi.runOnlyPendingTimers());
    vi.useRealTimers();
  });

  it.each([false, true])("has its full words as a tooltip under the pointer (this page: %s)", (last) => {
    cut = [name];
    one(last);
    expect(screen.getByText(name)).toHaveClass("truncate", "min-w-0");
    rest(screen.getByText(name));
    expect(tip()).toHaveTextContent(name);
  });

  it("is cut where its own writing ends, also on a page that is written right to left", () => {
    one();
    expect(screen.getByText(name)).toHaveAttribute("dir", "auto");
  });

  it("has no tooltip while there is room for it", () => {
    one();
    rest(screen.getByText(name));
    expect(tip()).toBeNull();
  });

  it("is a stop for the keyboard when it is no link, only while it is cut, and never while the focus is on it", () => {
    cut = [name];
    const { rerender } = one(true);
    const here = screen.getByText(name);
    expect(here).toHaveAttribute("tabindex", "0");
    act(() => here.focus());
    cut = [];
    const again = () =>
      rerender(
        <TooltipProvider>
          <Breadcrumbs>
            <Breadcrumb current>{name}</Breadcrumb>
          </Breadcrumbs>
        </TooltipProvider>,
      );
    again();
    expect(here).toHaveFocus();
    expect(here).toHaveAttribute("tabindex", "0");
    act(() => here.blur());
    expect(here).not.toHaveAttribute("tabindex");
  });

  it("adds no stop to a link, or to a name that fits", () => {
    cut = [name];
    one();
    expect(screen.getByText(name)).not.toHaveAttribute("tabindex");
    draw(<Breadcrumb current>Short</Breadcrumb>);
    expect(screen.getByText("Short")).not.toHaveAttribute("tabindex");
  });
});

describe.each([
  ["with the browser's popover", true],
  ["in a browser without it", false],
])("the names behind the dots, %s", (_, has) => {
  let take = () => {};
  beforeEach(() => {
    if (has) take = givePopover();
  });
  afterEach(() => {
    take();
    take = () => {};
  });

  it("are not in the page until the dots are pressed, and then are links in their order", async () => {
    draw(trail(many(7)));
    expect(screen.queryByText("Projects")).toBeNull();
    expect(dots()).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(dots());
    expect(inPanel()).toEqual(["Projects", "North basin", "Quay repairs", "Surveys"]);
    expect(within(panel()!).getAllByRole("link", { hidden: true }).map((a) => a.getAttribute("href"))).toEqual(["#1", "#2", "#3", "#4"]);
    expect(dots()).toHaveAttribute("aria-expanded", "true");
    for (const link of within(panel()!).getAllByRole("link", { hidden: true })) expect(link).toHaveClass("focus-ring-inside", "max-sm:py-2.5");
  });

  it("take a long name on several lines, and show a section that is not a page as plain text", async () => {
    draw([
      <Breadcrumb key="0" href="#0">Harbour</Breadcrumb>,
      <Breadcrumb key="1">Projects</Breadcrumb>,
      <Breadcrumb key="2" href="#2">North basin</Breadcrumb>,
      ...trail(["Quay", "March"]),
    ]);
    await userEvent.click(dots());
    expect(within(panel()!).getAllByRole("link", { hidden: true })).toHaveLength(1);
    const plain = within(panel()!).getByText("Projects");
    expect(plain.tagName).toBe("SPAN");
    expect(plain).toHaveClass("wrap-anywhere", "role-subtle");
    expect(plain).not.toHaveClass("truncate");
  });

  it("are reached by the keyboard, and Escape puts the focus back on the dots", async () => {
    draw(trail(many(7)));
    await userEvent.tab();
    await userEvent.tab();
    expect(dots()).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    // The focus is in the panel and not on a link: an Enter that is still held down goes nowhere.
    expect(panel()).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "Projects", hidden: true })).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await closed();
    expect(dots()).toHaveFocus();
  });

  it("close when one is pressed, also when a router has prevented the event, and hear the caller", async () => {
    const went = vi.fn();
    draw([
      <Breadcrumb key="0" href="#0">Harbour</Breadcrumb>,
      <Breadcrumb key="1" asChild onClick={() => went("ours")}>
        <a
          href="#1"
          onClick={(event) => {
            event.preventDefault();
            went("router");
          }}
        >
          Projects
        </a>
      </Breadcrumb>,
      ...trail(["North basin", "Quay", "March"]),
    ]);
    await userEvent.click(dots());
    await userEvent.click(screen.getByRole("link", { name: "Projects", hidden: true }));
    expect(went.mock.calls).toEqual([["router"], ["ours"]]);
    await closed();
    expect(dots()).toHaveFocus();
  });

  it("stay open when a name that is no link is pressed", async () => {
    draw([<Breadcrumb key="0" href="#0">Harbour</Breadcrumb>, <Breadcrumb key="1">Projects</Breadcrumb>, ...trail(["North basin", "Quay", "March"])]);
    await userEvent.click(dots());
    await userEvent.click(screen.getByText("Projects"));
    expect(inPanel()).toEqual(["Projects", "North basin"]);
  });

  it("close on a press outside", async () => {
    draw(trail(many(5)));
    await userEvent.click(dots());
    await userEvent.click(screen.getByRole("button", { name: "Elsewhere" }));
    await closed();
  });

  it("are not opened again by an Enter that is still held down", () => {
    draw(trail(many(5)));
    // `false` is what the browser hears when a handler prevented the key: then it presses nothing.
    expect(fireEvent.keyDown(dots(), { key: "Enter" })).toBe(true);
    expect(fireEvent.keyDown(dots(), { key: "Enter", repeat: true })).toBe(false);
  });

  it("have a button and a panel with the caller's word", async () => {
    draw(trail(many(5)), { moreLabel: "Plus de lieux" });
    await userEvent.click(screen.getByRole("button", { name: "Plus de lieux" }));
    expect(screen.getByRole("dialog", { name: "Plus de lieux", hidden: true })).toBeInTheDocument();
  });
});
