import { act, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { givePopover } from "../../lib/testing/give-popover";
import { Dialog, DialogContent, DialogTitle } from "../dialog/dialog";
import { Field } from "../input/input";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxGroup, ComboboxInput, type ComboboxInputProps, ComboboxItem, ComboboxLoading, type ComboboxProps } from "./combobox";

const CITIES = ["Accra", "Bogotá", "Hanoi", "Lima", "Lisbon"];
const Cities = ({ input, items = CITIES, off = [], ...root }: ComboboxProps & { input?: ComboboxInputProps; items?: string[]; off?: string[] }) => (
  <Combobox {...root}>
    <ComboboxInput aria-label="City" {...input} />
    <ComboboxContent>
      <ComboboxEmpty>No city matches.</ComboboxEmpty>
      {items.map((city) => (
        <ComboboxItem key={city} value={city.slice(0, 3)} disabled={off.includes(city)}>
          {city}
        </ComboboxItem>
      ))}
    </ComboboxContent>
  </Combobox>
);

const field = () => screen.getByRole<HTMLInputElement>("combobox", { hidden: true });
const panel = () => document.querySelector<HTMLElement>('[data-8gn1-combobox-content][data-state="open"]');
const seen = () => [...(panel()?.querySelectorAll('[role="option"]:not([hidden])') ?? [])].map((item) => item.textContent);
const active = () => document.getElementById(field().getAttribute("aria-activedescendant") ?? "")?.textContent ?? null;
const item = (name: string) => screen.getByRole("option", { name, hidden: true });
const said = () => document.querySelector("span[role=status]")?.textContent;
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
const press = (key: string, more = {}) => fireEvent.keyDown(field(), { key, ...more });
const type = (text: string) => {
  act(() => field().focus());
  fireEvent.change(field(), { target: { value: text } });
};
const leave = () => act(() => field().blur());
const pointer = (el: Element) => {
  fireEvent.pointerDown(el);
  fireEvent.pointerUp(el);
  fireEvent.click(el);
};

describe.each([
  ["with the browser's popover", true],
  ["in a browser without it", false],
])("Combobox, %s", (_, has) => {
  let take = () => {};
  beforeEach(() => {
    vi.useFakeTimers();
    if (has) take = givePopover();
  });
  afterEach(() => {
    act(() => void vi.runOnlyPendingTimers());
    vi.useRealTimers();
    take();
    take = () => {};
  });

  describe("at rest", () => {
    it("is an Input that says it has a list, and the page holds nothing else of it", () => {
      const { container } = render(<Cities />);
      expect(container.innerHTML).toBe(container.querySelector("input")!.outerHTML);
      expect(document.body.children).toHaveLength(1);
      expect(field()).toHaveAttribute("aria-expanded", "false");
      expect(field()).toHaveAttribute("aria-autocomplete", "list");
      expect(field()).not.toHaveAttribute("aria-controls");
      expect(field()).toHaveClass("control-md", "corner-sm", "max-sm:text-title");
      expect(field()).toHaveAttribute("data-8gn1-combobox-input", "");
      expect(field()).not.toHaveAttribute("data-8gn1-input");
    });

    it.each(["xs", "sm", "md", "lg"] as const)("has the height of every control, %s", (size) => {
      render(<Cities input={{ size }} />);
      expect(field()).toHaveClass(`control-${size}`);
    });

    it("shows the words of what is chosen", () => {
      render(<Cities defaultValue="Bog" />);
      expect(field()).toHaveValue("Bogotá");
    });

    it("knows the words of an item the client has wrapped, and textValue comes before what it holds", () => {
      const City = () => (
        <ComboboxItem value="x" textValue="Lisbon">
          <i>LI</i> Lisbon, Portugal
        </ComboboxItem>
      );
      render(
        <Combobox defaultValue="x">
          <ComboboxInput aria-label="City" />
          <ComboboxContent>
            <ComboboxEmpty>None.</ComboboxEmpty>
            <City />
          </ComboboxContent>
        </Combobox>,
      );
      expect(field()).toHaveValue("Lisbon");
    });

    it("passes on what belongs to an input, and its ref", () => {
      const ref = React.createRef<HTMLInputElement>();
      render(
        <Combobox>
          <ComboboxInput ref={ref} id="city" placeholder="Choose" className="w-48" aria-invalid />
          <ComboboxContent>
            <ComboboxEmpty>None.</ComboboxEmpty>
          </ComboboxContent>
        </Combobox>,
      );
      expect(ref.current).toBe(field());
      expect(field()).toHaveAttribute("id", "city");
      expect(field()).toHaveAttribute("placeholder", "Choose");
      expect(field()).toHaveClass("w-48");
    });
  });

  describe("opening", () => {
    it("a press opens the whole list, at the chosen one, with the words marked", () => {
      render(<Cities defaultValue="Lim" />);
      pointer(field());
      expect(seen()).toEqual(CITIES);
      expect(active()).toBe("Lima");
      expect([field().selectionStart, field().selectionEnd]).toEqual([0, 4]);
      expect(field()).toHaveAttribute("aria-expanded", "true");
      expect(field()).toHaveAttribute("aria-controls", screen.getByRole("listbox").id);
      expect(screen.getByRole("listbox")).toHaveAttribute("aria-label", "City");
    });

    it("the focus alone opens nothing", () => {
      render(<Cities />);
      act(() => field().focus());
      expect(panel()).toBeNull();
    });

    it.each([
      ["ArrowDown", {}, "Accra"],
      ["ArrowUp", {}, "Lisbon"],
      ["ArrowDown", { altKey: true }, "Accra"],
    ])("%s %o opens it at %s", (key, more, first) => {
      render(<Cities />);
      expect(press(key, more)).toBe(false);
      expect(active()).toBe(first);
    });

    it("does not open when it is disabled or read-only", () => {
      const { rerender } = render(<Cities disabled />);
      expect(field()).toBeDisabled();
      rerender(<Cities input={{ readOnly: true }} />);
      pointer(field());
      press("ArrowDown");
      expect(panel()).toBeNull();
    });

    it("its owner opens and closes it, and is asked", () => {
      const asked = vi.fn();
      const { rerender } = render(<Cities open={false} onOpenChange={asked} />);
      pointer(field());
      expect(asked).toHaveBeenLastCalledWith(true);
      expect(panel()).toBeNull();
      rerender(<Cities open onOpenChange={asked} />);
      expect(panel()).toBeVisible();
      press("Escape");
      expect(asked).toHaveBeenLastCalledWith(false);
      expect(panel()).toBeVisible();
    });

    it("defaultOpen, and the panel has the look of the foundations", () => {
      render(<Cities defaultOpen />);
      expect(panel()).toHaveClass("border", "border-border", "shadow-overlay", "corner-md");
      expect(item("Lima")).toHaveClass("corner-sm", "text-small", "role-default", "max-sm:min-h-12");
    });
  });

  describe("finding", () => {
    it("typing opens it, narrows by the words, and marks the first match", () => {
      render(<Cities />);
      type("LI");
      expect(seen()).toEqual(["Lima", "Lisbon"]);
      expect(active()).toBe("Lima");
      type("bogota");
      expect(seen()).toEqual(["Bogotá"]);
    });

    it("says in words when nothing matches, and Enter leaves the typed text alone", () => {
      render(<Cities />);
      type("zzz");
      expect(seen()).toEqual([]);
      expect(panel()).toHaveTextContent("No city matches.");
      expect(screen.queryByRole("listbox")).toBeNull();
      expect(press("Enter")).toBe(false);
      expect(field()).toHaveValue("zzz");
      expect(panel()).toBeVisible();
    });

    it("a heading goes when none of its items match, and names its group", () => {
      render(
        <Combobox>
          <ComboboxInput aria-label="City" />
          <ComboboxContent>
            <ComboboxEmpty>None.</ComboboxEmpty>
            <ComboboxGroup label="Near">
              <ComboboxItem value="a">Lima</ComboboxItem>
            </ComboboxGroup>
            <ComboboxGroup label="Far">
              <ComboboxItem value="b">Hanoi</ComboboxItem>
            </ComboboxGroup>
          </ComboboxContent>
        </Combobox>,
      );
      type("han");
      expect(screen.getAllByRole("group")).toHaveLength(1);
      expect(screen.getByRole("group", { name: "Far" })).toBeVisible();
      expect(screen.getByText("Far")).toHaveClass("text-label");
    });

    it("follows a list that changes, in the order of the page", () => {
      const { rerender } = render(<Cities items={["Lima", "Hanoi"]} defaultOpen />);
      rerender(<Cities items={["Accra", "Lima", "Hanoi"]} defaultOpen />);
      press("Home");
      expect(active()).toBe("Accra");
      rerender(<Cities items={["Hanoi", "Lima"]} defaultOpen />);
      press("Home");
      expect(active()).toBe("Hanoi");
    });

    it("says how many match, after a rest, in the client's words too", () => {
      const { unmount } = render(<Cities />);
      type("li");
      expect(said()).toBe("");
      wait(500);
      expect(said()).toBe("2 matches");
      type("lis");
      wait(500);
      expect(said()).toBe("1 match");
      type("x");
      wait(500);
      expect(said()).toBe("No city matches.");
      unmount();
      render(
        <Combobox defaultOpen>
          <ComboboxInput aria-label="Stadt" />
          <ComboboxContent countLabel={(n) => `${n} Treffer`}>
            <ComboboxEmpty>Nichts.</ComboboxEmpty>
            <ComboboxItem value="a">Lima</ComboboxItem>
          </ComboboxContent>
        </Combobox>,
      );
      wait(500);
      expect(said()).toBe("1 Treffer");
    });
  });

  describe("the keys", () => {
    it("Down, Up, Home and End move, pass over a disabled one and stop at the ends", () => {
      render(<Cities off={["Bogotá"]} />);
      const at = (key: string) => (press(key), active());
      expect(["ArrowDown", "ArrowDown", "ArrowDown", "ArrowUp", "End", "ArrowDown", "Home", "ArrowUp"].map(at)).toEqual(["Accra", "Hanoi", "Lima", "Hanoi", "Lisbon", "Lisbon", "Accra", "Accra"]);
    });

    it("Enter chooses and closes, and the focus stays in the field", () => {
      const chosen = vi.fn();
      render(<Cities onValueChange={chosen} />);
      type("li");
      press("ArrowDown");
      expect(press("Enter")).toBe(false);
      expect(chosen.mock.calls).toEqual([["Lis"]]);
      expect(field()).toHaveValue("Lisbon");
      expect(field()).toHaveFocus();
      expect(panel()).toBeNull();
      // Closed, Enter belongs to the form.
      expect(press("Enter")).toBe(true);
    });

    it("Escape closes and puts the chosen words back", () => {
      const chosen = vi.fn();
      render(<Cities defaultValue="Lim" onValueChange={chosen} />);
      type("ha");
      press("Escape");
      expect(field()).toHaveValue("Lima");
      expect(panel()).toBeNull();
      expect(chosen).not.toHaveBeenCalled();
    });

    it("leaves the keys alone while a letter is put together, and with Shift or Control", () => {
      render(<Cities />);
      type("li");
      for (const more of [{ isComposing: true }, { shiftKey: true }, { ctrlKey: true }, { metaKey: true }]) expect(press("Home", more)).toBe(true);
      expect(press("Enter", { isComposing: true })).toBe(true);
      expect(field()).toHaveValue("li");
    });

    // Safari ends the word first and then sends the key, no longer as a part of the word but with this number.
    it.each([["while a word is put together", { isComposing: true }], ["with the key that ends the word in Safari", { keyCode: 229 }]])("does nothing %s", (_, more) => {
      const chosen = vi.fn();
      render(<Cities onValueChange={chosen} />);
      type("li");
      expect(press("Enter", more)).toBe(true);
      expect(press("Escape", more)).toBe(true);
      expect(chosen).not.toHaveBeenCalled();
      expect(panel()).not.toBeNull();
      expect(field()).toHaveValue("li");
    });

    it("scrolls the active item into sight, and not for the pointer", () => {
      render(<Cities defaultOpen />);
      const list = panel()!;
      list.style.padding = "0";
      Object.defineProperty(list, "clientHeight", { value: 100 });
      CITIES.forEach((city, i) => {
        Object.defineProperty(item(city), "offsetTop", { value: i * 40 });
        Object.defineProperty(item(city), "offsetHeight", { value: 40 });
        Object.defineProperty(item(city), "offsetParent", { value: list });
      });
      press("End");
      expect(list.scrollTop).toBe(100);
      press("ArrowUp");
      expect(list.scrollTop).toBe(100);
      press("ArrowUp");
      press("ArrowUp");
      expect(list.scrollTop).toBe(40);
      press("Home");
      expect(list.scrollTop).toBe(0);
      fireEvent.pointerMove(item("Lisbon"), { clientX: 5, clientY: 5 });
      expect(active()).toBe("Lisbon");
      expect(list.scrollTop).toBe(0);
    });

    it("Alt and Up closes", () => {
      render(<Cities defaultOpen />);
      press("ArrowUp", { altKey: true });
      expect(panel()).toBeNull();
    });

    it("the caller's own handler comes first and can prevent", () => {
      render(<Cities input={{ onKeyDown: (event) => event.key === "ArrowDown" && event.preventDefault() }} />);
      press("ArrowDown");
      expect(panel()).toBeNull();
    });
  });

  describe("leaving", () => {
    it("half a word goes, and the chosen words come back", () => {
      const chosen = vi.fn();
      render(<Cities defaultValue="Lim" onValueChange={chosen} />);
      type("ha");
      leave();
      expect(field()).toHaveValue("Lima");
      expect(chosen).not.toHaveBeenCalled();
      expect(panel()).toBeNull();
    });

    it("the whole name of a choice is that choice", () => {
      const chosen = vi.fn();
      render(<Cities onValueChange={chosen} />);
      type("bogota");
      leave();
      expect(chosen.mock.calls).toEqual([["Bog"]]);
      expect(field()).toHaveValue("Bogotá");
    });

    it("an emptied field means none", () => {
      const chosen = vi.fn();
      render(<Cities defaultValue="Lim" onValueChange={chosen} />);
      type("");
      expect(seen()).toEqual(CITIES);
      expect(active()).toBeNull();
      expect(chosen).not.toHaveBeenCalled();
      leave();
      expect(chosen.mock.calls).toEqual([[null]]);
      expect(field()).toHaveValue("");
    });

    it("unless it is required", () => {
      const chosen = vi.fn();
      render(<Cities defaultValue="Lim" required onValueChange={chosen} />);
      type("");
      leave();
      expect(chosen).not.toHaveBeenCalled();
      expect(field()).toHaveValue("Lima");
      expect(field()).toBeRequired();
    });

    it("a press outside closes, one that scrolls does not", () => {
      render(
        <div>
          <Cities defaultValue="Lim" />
          <p>Outside</p>
        </div>,
      );
      type("ha");
      const outside = screen.getByText("Outside");
      fireEvent.pointerDown(outside);
      fireEvent.pointerCancel(outside);
      expect(panel()).toBeVisible();
      pointer(outside);
      expect(panel()).toBeNull();
      expect(field()).toHaveValue("Lima");
    });

    it("another window does not count as leaving", () => {
      render(<Cities />);
      type("ha");
      fireEvent.blur(field());
      expect(panel()).toBeVisible();
      expect(field()).toHaveValue("ha");
    });
  });

  describe("the list", () => {
    it("a press chooses, and does not take the focus from the field", () => {
      const chosen = vi.fn();
      render(<Cities onValueChange={chosen} />);
      type("");
      act(() => field().focus());
      pointer(field());
      expect(fireEvent.mouseDown(item("Hanoi"))).toBe(false);
      pointer(item("Hanoi"));
      expect(chosen.mock.calls).toEqual([["Han"]]);
      expect(field()).toHaveValue("Hanoi");
      expect(panel()).toBeNull();
    });

    it("the chosen one carries a check, and says so", () => {
      render(<Cities defaultValue="Han" defaultOpen />);
      expect(item("Hanoi")).toHaveAttribute("aria-selected", "true");
      expect(item("Hanoi").querySelector("svg")).not.toHaveClass("invisible");
      expect(item("Lima")).toHaveAttribute("aria-selected", "false");
      expect(item("Lima").querySelector("svg")).toHaveClass("invisible");
    });

    it("a disabled one cannot be chosen", () => {
      const chosen = vi.fn();
      render(<Cities off={["Lima"]} defaultOpen onValueChange={chosen} />);
      expect(item("Lima")).toHaveAttribute("aria-disabled", "true");
      pointer(item("Lima"));
      expect(chosen).not.toHaveBeenCalled();
      expect(panel()).toBeVisible();
    });

    it("the pointer marks, when it moves and is no finger", () => {
      render(<Cities defaultOpen />);
      const move = (name: string, x: number, pointerType = "mouse") => act(() => void item(name).dispatchEvent(Object.assign(new MouseEvent("pointermove", { bubbles: true, clientX: x }), { pointerType })));
      move("Lima", 5, "touch");
      expect(active()).toBeNull();
      move("Lima", 5);
      expect(active()).toBe("Lima");
      press("ArrowDown");
      // The list has scrolled under a pointer that has not moved.
      move("Lima", 5);
      expect(active()).toBe("Lisbon");
    });

    it("an item's own handler comes first and can prevent", () => {
      const chosen = vi.fn();
      render(
        <Combobox defaultOpen onValueChange={chosen}>
          <ComboboxInput aria-label="City" />
          <ComboboxContent>
            <ComboboxEmpty>None.</ComboboxEmpty>
            <ComboboxItem value="a" onClick={(event) => event.preventDefault()}>
              Lima
            </ComboboxItem>
          </ComboboxContent>
        </Combobox>,
      );
      pointer(item("Lima"));
      expect(chosen).not.toHaveBeenCalled();
    });

    it("a value its owner holds stays until the owner changes it", () => {
      const { rerender } = render(<Cities value="Lim" />);
      type("han");
      press("Enter");
      expect(field()).toHaveValue("Lima");
      rerender(<Cities value="Han" />);
      expect(field()).toHaveValue("Hanoi");
      rerender(<Cities value={null} />);
      expect(field()).toHaveValue("");
    });
  });

  describe("a search on a server", () => {
    const Server = ({ items, busy, onText, ...root }: ComboboxProps & { items: string[]; busy?: boolean; onText?: (text: string) => void }) => {
      const [text, setText] = React.useState("");
      return (
        <Combobox filter={false} inputValue={text} onInputValueChange={(next) => (setText(next), onText?.(next))} {...root}>
          <ComboboxInput aria-label="City" />
          <ComboboxContent>
            {busy ? <ComboboxLoading>Searching</ComboboxLoading> : null}
            <ComboboxEmpty>No city matches.</ComboboxEmpty>
            {items.map((city) => (
              <ComboboxItem key={city} value={city}>
                {city}
              </ComboboxItem>
            ))}
          </ComboboxContent>
        </Combobox>
      );
    };

    it("shows what the client gives, and tells the typed text, which is empty when the typing has ended", () => {
      const text = vi.fn();
      const { rerender } = render(<Server items={["Lima"]} onText={text} />);
      type("quito");
      expect(seen()).toEqual(["Lima"]);
      rerender(<Server items={["Quito"]} onText={text} />);
      expect(active()).toBe("Quito");
      press("Enter");
      expect(field()).toHaveValue("Quito");
      expect(text.mock.calls).toEqual([["quito"], [""]]);
    });

    it("a form that is reset shows the first choice again, also when the list no longer has it", () => {
      const form = (items: string[]) => (
        <form>
          <Server items={items} defaultValue="Lima" />
        </form>
      );
      const { rerender } = render(form(["Lima", "Quito"]));
      type("qui");
      rerender(form(["Quito"]));
      press("Enter");
      expect(field()).toHaveValue("Quito");
      act(() => document.querySelector("form")!.reset());
      expect(field()).toHaveValue("Lima");
    });

    it("keeps the words of the old choice while the client has not taken the new one", () => {
      const { rerender } = render(<Server items={["Lima", "Quito"]} value="Lima" />);
      type("qui");
      rerender(<Server items={["Quito"]} value="Lima" />);
      press("Enter");
      expect(field()).toHaveValue("Lima");
      rerender(<Server items={["Quito"]} value="Quito" />);
      expect(field()).toHaveValue("Quito");
    });

    it("knows the words of an item that was in the list before", () => {
      const { rerender } = render(<Server items={["Lima", "Quito"]} value={null} />);
      rerender(<Server items={["Quito"]} value={null} />);
      rerender(<Server items={["Quito"]} value="Lima" />);
      expect(field()).toHaveValue("Lima");
    });

    it("while it runs it says so, and Enter chooses nothing from the old list", () => {
      const chosen = vi.fn();
      const { rerender } = render(<Server items={["Lima"]} busy onValueChange={chosen} />);
      type("q");
      expect(panel()).toHaveTextContent("Searching");
      expect(panel()!.querySelector("[data-8gn1-spinner]")).toHaveAttribute("aria-hidden");
      expect(screen.getByRole("listbox")).toHaveAttribute("aria-busy", "true");
      press("Enter");
      expect(chosen).not.toHaveBeenCalled();
      wait(500);
      expect(said()).toBe("Searching");
      rerender(<Server items={[]} busy onValueChange={chosen} />);
      expect(panel()).not.toHaveTextContent("No city matches.");
      rerender(<Server items={[]} onValueChange={chosen} />);
      expect(panel()).toHaveTextContent("No city matches.");
    });

    it("keeps the chosen words when the item leaves the list", () => {
      const { rerender } = render(<Server items={["Lima"]} defaultValue="Lima" />);
      rerender(<Server items={["Quito"]} defaultValue="Lima" />);
      expect(field()).toHaveValue("Lima");
    });
  });

  describe("in a form", () => {
    const sent = () => [...new FormData(document.querySelector("form")!).entries()];
    it("sends the value under its name, and nothing for none", () => {
      render(
        <form>
          <Cities name="city" />
        </form>,
      );
      expect(sent()).toEqual([]);
      type("han");
      expect(sent()).toEqual([]);
      press("Enter");
      expect(sent()).toEqual([["city", "Han"]]);
    });

    it("sends nothing when it is disabled", () => {
      render(
        <form>
          <Cities name="city" defaultValue="Han" disabled />
        </form>,
      );
      expect(sent()).toEqual([]);
    });

    it("goes back to its first choice with the form", () => {
      render(
        <form>
          <Cities name="city" defaultValue="Lim" />
        </form>,
      );
      type("han");
      press("Enter");
      act(() => document.querySelector("form")!.reset());
      expect(field()).toHaveValue("Lima");
      expect(sent()).toEqual([["city", "Lim"]]);
    });

    it("without a choice, a required one stops the form", () => {
      render(
        <form>
          <Cities required />
        </form>,
      );
      expect(document.querySelector("form")!.checkValidity()).toBe(false);
      type("han");
      press("Enter");
      expect(document.querySelector("form")!.checkValidity()).toBe(true);
    });

    it("a browser that fills the field in chooses, without opening", () => {
      const chosen = vi.fn();
      render(<Cities onValueChange={chosen} />);
      fireEvent.change(field(), { target: { value: "Hanoi" } });
      expect(chosen.mock.calls).toEqual([["Han"]]);
      expect(panel()).toBeNull();
    });

    it("a browser that fills in words that no item has changes nothing, and `required` still holds", () => {
      render(
        <form>
          <Cities required name="city" />
        </form>,
      );
      fireEvent.change(field(), { target: { value: "Atlantis" } });
      expect(field()).toHaveValue("");
      expect(panel()).toBeNull();
      expect(document.querySelector("form")!.checkValidity()).toBe(false);
    });

    it("typing inside a shadow root is typing", () => {
      const host = document.body.appendChild(document.createElement("div"));
      const root = host.attachShadow({ mode: "open" });
      const { unmount } = render(<Cities />, { container: root.appendChild(document.createElement("div")) });
      const inner = root.querySelector("input")!;
      act(() => inner.focus());
      fireEvent.change(inner, { target: { value: "li" } });
      expect(inner).toHaveValue("li");
      expect(inner).toHaveAttribute("aria-expanded", "true");
      unmount();
      host.remove();
    });
  });

  describe("two items with the same words", () => {
    const Two = (root: ComboboxProps) => (
      <Combobox {...root}>
        <ComboboxInput aria-label="Owner" />
        <ComboboxContent>
          <ComboboxItem value="one">John Smith</ComboboxItem>
          <ComboboxItem value="two">John Smith</ComboboxItem>
          <ComboboxItem value="three">Ada Quill</ComboboxItem>
        </ComboboxContent>
      </Combobox>
    );

    it("the chosen one stays when its words are typed again", () => {
      const chosen = vi.fn();
      render(<Two defaultValue="two" onValueChange={chosen} />);
      type("John Smit");
      type("John Smith");
      leave();
      expect(chosen).not.toHaveBeenCalled();
      expect(field()).toHaveValue("John Smith");
    });

    it("words that fit two choose neither, when the field is left and when the browser fills it in", () => {
      const chosen = vi.fn();
      render(<Two defaultValue="three" onValueChange={chosen} />);
      type("john smith");
      leave();
      fireEvent.change(field(), { target: { value: "John Smith" } });
      expect(chosen).not.toHaveBeenCalled();
      expect(field()).toHaveValue("Ada Quill");
    });
  });

  describe("where it lies", () => {
    it("in the part of the window that a phone's keyboard leaves free", () => {
      vi.stubGlobal("visualViewport", { pageLeft: 0, pageTop: 0, width: 390, height: 300, scale: 1 });
      render(<Cities defaultOpen />);
      const room = panel()!.style.getPropertyValue("--room");
      vi.unstubAllGlobals();
      // All of the 300, without the gap at the field and at the edge.
      expect(room).toBe("292px");
    });

    it("inside the dialog around it, and one Escape leaves the dialog open", () => {
      const closed = vi.fn();
      render(
        <Dialog open onOpenChange={closed}>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>Ship from</DialogTitle>
            <Cities />
          </DialogContent>
        </Dialog>,
      );
      type("li");
      expect(document.querySelector("[role=dialog]")).toContainElement(panel());
      fireEvent.keyDown(field(), { key: "Escape" });
      expect(panel()).toBeNull();
      expect(closed).not.toHaveBeenCalled();
      fireEvent.keyDown(field(), { key: "Escape" });
      expect(closed).toHaveBeenCalledWith(false);
    });

    it("inside a popover, a choice and one Escape leave the popover open", () => {
      const closed = vi.fn();
      render(
        <Popover defaultOpen onOpenChange={closed}>
          <PopoverTrigger>Filters</PopoverTrigger>
          <PopoverContent>
            <Cities />
          </PopoverContent>
        </Popover>,
      );
      type("li");
      pointer(item("Lima"));
      expect(field()).toHaveValue("Lima");
      type("li");
      press("Escape");
      expect(panel()).toBeNull();
      expect(closed).not.toHaveBeenCalled();
    });

    it("two on one page: Escape belongs to the open one", () => {
      const other = vi.fn();
      const { container } = render(
        <div>
          <Cities defaultOpen />
          <Cities onOpenChange={other} />
        </div>,
      );
      fireEvent.keyDown(container.querySelectorAll("input")[1]!, { key: "Escape" });
      expect(panel()).toBeNull();
      expect(other).not.toHaveBeenCalled();
    });

    it("inside the region that sets its density", () => {
      render(
        <div data-density="comfortable">
          <p>
            From <Cities />
          </p>
        </div>,
      );
      type("li");
      expect(document.querySelector("[data-density]")).toContainElement(panel());
    });

    it("leaves nothing behind", () => {
      const { unmount } = render(<Cities defaultOpen />);
      unmount();
      expect(document.body.textContent).toBe("");
      expect(document.body.querySelector("[role=listbox]")).toBeNull();
    });
  });

  it("takes the name of its Field, and gives it to the list", () => {
    render(
      <Field label="Ship from" htmlFor="from">
        <Cities input={{ id: "from", "aria-label": undefined }} />
      </Field>,
    );
    expect(screen.getByRole("combobox", { name: "Ship from" })).toBe(field());
    type("li");
    expect(screen.getByRole("listbox", { name: "Ship from" })).toBeVisible();
  });

  it("a part outside a Combobox says where it belongs", () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ComboboxInput />)).toThrow("<ComboboxInput> must be inside <Combobox>.");
    expect(() => render(<ComboboxItem value="a">A</ComboboxItem>)).toThrow("<ComboboxItem> must be inside <Combobox>.");
    quiet.mockRestore();
  });
});
