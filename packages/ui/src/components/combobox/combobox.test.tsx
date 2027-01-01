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

  // Small faults (#363).
  describe("switched off while its list is open", () => {
    const opened = {
      "by the keys": () => (act(() => field().focus()), press("ArrowDown")),
      "by a press": () => (act(() => field().focus()), fireEvent.click(field())),
      "by typing": () => type("li"),
    };
    it.each(Object.keys(opened) as (keyof typeof opened)[])("opened %s, it is closed when it is switched on again", (how) => {
      const onOpenChange = vi.fn();
      const { rerender } = render(<Cities onOpenChange={onOpenChange} />);
      opened[how]();
      expect(panel()).not.toBeNull();
      rerender(<Cities onOpenChange={onOpenChange} disabled />);
      rerender(<Cities onOpenChange={onOpenChange} />);
      expect(panel()).toBeNull();
      expect(field()).toHaveAttribute("aria-expanded", "false");
      expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
    });

    it("tells an app that holds `open` itself to close, once, and opens again only if the app keeps it open", () => {
      const onOpenChange = vi.fn();
      const { rerender } = render(<Cities open onOpenChange={onOpenChange} />);
      rerender(<Cities open disabled onOpenChange={onOpenChange} />);
      rerender(<Cities open disabled onOpenChange={onOpenChange} />);
      expect(panel()).toBeNull();
      expect(onOpenChange.mock.calls).toEqual([[false]]);
      rerender(<Cities open={false} onOpenChange={onOpenChange} />);
      expect(panel()).toBeNull();
    });

    it("says nothing when it is switched off from the start, and in StrictMode too", () => {
      const onOpenChange = vi.fn();
      const { rerender } = render(<Cities defaultOpen disabled onOpenChange={onOpenChange} />, { reactStrictMode: true });
      expect(onOpenChange).not.toHaveBeenCalled();
      rerender(<Cities defaultOpen onOpenChange={onOpenChange} />);
      expect(panel()).not.toBeNull();
    });
  });

  it("names its list as the field is named, also by `aria-labelledby`", () => {
    render(
      <>
        <span id="where">Where to</span>
        <Cities input={{ "aria-labelledby": "where", "aria-label": undefined }} defaultOpen />
      </>,
    );
    expect(screen.getByRole("listbox", { hidden: true })).toHaveAccessibleName("Where to");
  });

  it("says the new words when nothing matches still, after each letter, and the same words only once", () => {
    const Echo = () => {
      const [typed, setTyped] = React.useState("");
      return (
        <Combobox onInputValueChange={setTyped}>
          <ComboboxInput aria-label="City" />
          <ComboboxContent>
            <ComboboxEmpty>Nothing is called {typed}.</ComboboxEmpty>
            <ComboboxItem value="a">Lima</ComboboxItem>
          </ComboboxContent>
        </Combobox>
      );
    };
    render(<Echo />);
    const status = () => document.querySelector("span[role=status]")!;
    type("x");
    wait(500);
    expect(said()).toBe("Nothing is called x.");
    type("xy");
    wait(500);
    expect(said()).toBe("Nothing is called xy.");
    const heard = status().firstChild;
    wait(1000);
    expect(status().firstChild).toBe(heard);
  });

  it("keeps an app's own `null`, then a value that is not in its list, then one that is, with a filter of the app's own", () => {
    const { rerender } = render(<Cities value={null} filter={false} />);
    expect(field()).toHaveValue("");
    rerender(<Cities value="Nowhere" filter={false} />);
    expect(field()).toHaveValue("");
    rerender(<Cities value="Lim" filter={false} />);
    expect(field()).toHaveValue("Lima");
  });

  // What a person meets (#363, from the review of #347).
  describe("two of one name", () => {
    const Smiths = (props: ComboboxProps) => (
      <Combobox {...props}>
        <ComboboxInput aria-label="Owner" />
        <ComboboxContent>
          <ComboboxEmpty>Nobody.</ComboboxEmpty>
          <ComboboxItem value="1">John Smith</ComboboxItem>
          <ComboboxItem value="2">John Smith</ComboboxItem>
          <ComboboxItem value="3">Joan Ray</ComboboxItem>
        </ComboboxContent>
      </Combobox>
    );
    const marked = () => field().getAttribute("aria-activedescendant");

    it("the present choice is the marked one while it matches, and Enter keeps it", () => {
      const onValueChange = vi.fn();
      render(<Smiths defaultValue="2" onValueChange={onValueChange} />);
      type("john");
      expect(marked()).toBe(screen.getAllByRole("option", { hidden: true })[1]!.id);
      press("Enter");
      expect(onValueChange).not.toHaveBeenCalled();
      expect(field()).toHaveValue("John Smith");
    });

    it("the keys still move to the other, and words the choice does not match mark the first that does", () => {
      const onValueChange = vi.fn();
      render(<Smiths defaultValue="2" onValueChange={onValueChange} />);
      type("john");
      press("ArrowUp");
      press("Enter");
      expect(onValueChange).toHaveBeenLastCalledWith("1");
      type("joan");
      expect(active()).toBe("Joan Ray");
    });

    it("a choice that only has the typed letters in it does not stand before the one a person names", () => {
      const onValueChange = vi.fn();
      render(
        <Combobox defaultValue="ro" onValueChange={onValueChange}>
          <ComboboxInput aria-label="Country" />
          <ComboboxContent>
            <ComboboxItem value="om">Oman</ComboboxItem>
            <ComboboxItem value="ro">Romania</ComboboxItem>
          </ComboboxContent>
        </Combobox>,
      );
      type("oman");
      press("Enter");
      expect(onValueChange.mock.calls).toEqual([["om"]]);
    });

    it("with several the first that matches is marked, for Enter on a chosen one takes it away", () => {
      const onValueChange = vi.fn();
      render(<Smiths {...({ multiple: true, defaultValue: ["2"], onValueChange } as unknown as ComboboxProps)} />);
      type("john");
      press("Enter");
      expect(onValueChange.mock.calls).toEqual([[["2", "1"]]]);
    });
  });

  describe("a form around it", () => {
    const InForm = (props: ComboboxProps) => (
      <form aria-label="Trip">
        <Cities name="city" required {...props} />
      </form>
    );
    const form = () => screen.getByRole<HTMLFormElement>("form");

    it("is not valid with half a word and nothing chosen, and is again with a choice or an empty field", () => {
      render(<InForm />);
      type("Lis");
      expect(form().checkValidity()).toBe(false);
      expect(field().validity.customError).toBe(true);
      press("Enter");
      expect(field().validity.customError).toBe(false);
      expect(form().checkValidity()).toBe(true);
      type("zz");
      // A choice stands, and the form sends it.
      expect(form().checkValidity()).toBe(true);
    });

    it("says nothing of its own where the field is not required, or is empty", () => {
      const { unmount } = render(<InForm required={false} />);
      type("Lis");
      expect(form().checkValidity()).toBe(true);
      unmount();
      render(<InForm />);
      expect(field().validity.customError).toBe(false);
      expect(field().validity.valueMissing).toBe(true);
    });

    it("leaves a message of the app's own alone", () => {
      render(<InForm required={false} />);
      field().setCustomValidity("The app says no.");
      type("Lis");
      expect(field().validationMessage).toBe("The app says no.");
    });

    it("leaves it alone also when it comes while ours is there", () => {
      render(<InForm />);
      type("Li");
      field().setCustomValidity("The app says no.");
      type("Lis");
      expect(field().validationMessage).toBe("The app says no.");
      press("Enter");
      expect(field().validationMessage).toBe("The app says no.");
    });

    it("takes its own message back when the field was switched off in between", () => {
      const { rerender } = render(<InForm value={null} />);
      type("Lis");
      rerender(<InForm value={null} disabled />);
      rerender(<InForm value="Lim" disabled />);
      rerender(<InForm value="Lim" />);
      expect(field().validity.customError).toBe(false);
    });

    it("the same with several: half a word and no chip is not valid", () => {
      render(<InForm {...({ multiple: true } as unknown as ComboboxProps)} />);
      type("Lis");
      expect(form().checkValidity()).toBe(false);
      press("Enter");
      expect(form().checkValidity()).toBe(true);
    });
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

    it.each([
      ["is left in the list", [{ value: "one" }]],
      ["can be chosen", [{ value: "one" }, { value: "two", disabled: true }]],
    ])("the chosen one stays when only its namesake %s", (_, items) => {
      const chosen = vi.fn();
      const list = (items: { value: string; disabled?: boolean }[]) => (
        <Combobox filter={false} defaultValue="two" onValueChange={chosen}>
          <ComboboxInput aria-label="Owner" />
          <ComboboxContent>
            {items.map((item) => (
              <ComboboxItem key={item.value} {...item}>
                John Smith
              </ComboboxItem>
            ))}
          </ComboboxContent>
        </Combobox>
      );
      const { rerender } = render(list([{ value: "one" }, { value: "two" }]));
      rerender(list(items));
      type("John Smit");
      type("John Smith");
      leave();
      expect(chosen).not.toHaveBeenCalled();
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

  describe("several", () => {
    type SeveralProps = ComboboxProps<true> & { input?: ComboboxInputProps; items?: string[] };
    const Several = ({ input, items = CITIES, ...root }: Omit<SeveralProps, "multiple">) => (
      <Combobox multiple {...root}>
        <ComboboxInput aria-label="Cities" {...input} />
        <ComboboxContent>
          <ComboboxEmpty>No city matches.</ComboboxEmpty>
          {items.map((city) => (
            <ComboboxItem key={city} value={city.slice(0, 3)}>
              {city}
            </ComboboxItem>
          ))}
        </ComboboxContent>
      </Combobox>
    );
    const frame = () => field().parentElement!;
    const chips = () => [...document.querySelectorAll("[data-chip]")].map((chip) => chip.textContent);
    const remove = (name: string) => screen.getByRole("button", { name: `Remove ${name}`, hidden: true });
    const told = () => frame().querySelector("[role=status]")!.textContent;
    const sent = () => [...new FormData(document.querySelector("form")!).entries()];

    it("at rest has the frame of a field, in the height of every control, with no word of the chosen in the text", () => {
      render(<Several defaultValue={["Lim", "Han"]} input={{ size: "sm", className: "w-48", placeholder: "Choose" }} />);
      expect(frame()).toHaveClass("corner-sm", "border-border-strong", "bg-surface", "w-48");
      expect(field()).toHaveClass("control-sm", "-my-px", "max-sm:text-title");
      expect(field()).not.toHaveClass("w-48");
      expect(field()).toHaveValue("");
      expect(field()).not.toHaveAttribute("placeholder");
      expect(chips()).toEqual(["Lima", "Hanoi"]);
      expect(document.querySelector("[data-8gn1-badge]")).toHaveAttribute("data-8gn1-badge", "tone=neutral");
    });

    it("shows the placeholder while nothing is chosen", () => {
      render(<Several input={{ placeholder: "Choose" }} />);
      expect(field()).toHaveAttribute("placeholder", "Choose");
    });

    it("a chosen item has its words also when only an earlier list had it", () => {
      const { rerender } = render(<Several filter={false} value={[]} />);
      rerender(<Several filter={false} value={[]} items={["Accra"]} />);
      rerender(<Several filter={false} value={["Han"]} items={["Accra"]} />);
      expect(chips()).toEqual(["Hanoi"]);
    });

    it("words that fit two add neither, and a chosen one that is typed again stays", () => {
      const chosen = vi.fn();
      render(
        <Combobox multiple defaultValue={["ada"]} onValueChange={chosen}>
          <ComboboxInput aria-label="People" />
          <ComboboxContent>
            <ComboboxItem value="one">John Smith</ComboboxItem>
            <ComboboxItem value="two">John Smith</ComboboxItem>
            <ComboboxItem value="ada">Ada Quill</ComboboxItem>
          </ComboboxContent>
        </Combobox>,
      );
      for (const words of ["john smith", "ada quill"]) {
        type(words);
        leave();
      }
      expect(chosen).not.toHaveBeenCalled();
      expect(chips()).toEqual(["Ada Quill"]);
    });

    it("the key that ends a word in Safari adds nothing and removes nothing", () => {
      render(<Several defaultValue={["Lim"]} />);
      press("Backspace", { keyCode: 229 });
      type("han");
      press("Enter", { keyCode: 229 });
      expect(chips()).toEqual(["Lima"]);
    });

    it("a browser that fills the field in adds the one it names, and leaves no other words there", () => {
      render(
        <form>
          <Several required />
        </form>,
      );
      fireEvent.change(field(), { target: { value: "Atlantis" } });
      expect(field()).toHaveValue("");
      expect(document.querySelector("form")!.checkValidity()).toBe(false);
      fireEvent.change(field(), { target: { value: "Hanoi" } });
      expect(chips()).toEqual(["Hanoi"]);
      expect(document.querySelector("form")!.checkValidity()).toBe(true);
    });

    it("a label around it belongs to the field, and removes nothing", () => {
      const chosen = vi.fn();
      render(
        <label>
          <b>Cities</b>
          <Several defaultValue={["Lim", "Han"]} onValueChange={chosen} input={{ "aria-label": undefined }} />
        </label>,
      );
      expect(field().labels).toHaveLength(1);
      fireEvent.click(screen.getByText("Cities"));
      expect(panel()).not.toBeNull();
      expect(screen.getByRole("listbox", { name: "Cities" })).toBeInTheDocument();
      fireEvent.click(screen.getByText("Hanoi", { selector: "[data-chip] *" }));
      expect(chosen).not.toHaveBeenCalled();
      press("Escape");
      // Its own press goes no further, or the label would open the list.
      fireEvent.click(remove("Lima"));
      expect(chosen.mock.calls).toEqual([[["Han"]]]);
      expect(panel()).toBeNull();
    });

    it("in a fieldset that is switched off nothing opens and nothing is removed", () => {
      const chosen = vi.fn();
      render(
        <fieldset disabled>
          <Several defaultValue={["Lim"]} onValueChange={chosen} />
        </fieldset>,
      );
      fireEvent.click(frame());
      fireEvent.click(screen.getByText("Lima", { selector: "[data-chip] *" }));
      expect(panel()).toBeNull();
      expect(field()).toHaveAttribute("aria-expanded", "false");
      fireEvent.click(remove("Lima"));
      fireEvent.keyDown(remove("Lima"), { key: "Delete" });
      expect(chosen).not.toHaveBeenCalled();
    });

    it("Enter that is held down adds once, and does not send the form", () => {
      const chosen = vi.fn();
      render(<Several onValueChange={chosen} />);
      type("lis");
      press("Enter");
      for (let i = 0; i < 3; i++) expect(press("Enter", { repeat: true })).toBe(false);
      expect(chosen.mock.calls).toEqual([[["Lis"]]]);
      press("Enter");
      expect(chosen).toHaveBeenLastCalledWith([]);
    });

    it("a press on a button that has the focus hands the focus on, and one without it takes none", () => {
      render(<Several defaultValue={["Lim", "Han", "Acc"]} />);
      act(() => remove("Hanoi").focus());
      fireEvent.click(remove("Hanoi"));
      expect(remove("Accra")).toHaveFocus();
      fireEvent.click(remove("Accra"));
      expect(remove("Lima")).toHaveFocus();
      act(() => remove("Lima").blur());
      fireEvent.click(remove("Lima"));
      expect(document.body).toHaveFocus();
      expect(chips()).toEqual([]);
    });

    it("choosing adds, clears the text and leaves the list open and whole", () => {
      const chosen = vi.fn();
      const text = vi.fn();
      render(<Several onValueChange={chosen} onInputValueChange={text} />);
      type("lis");
      press("Enter");
      expect(chosen.mock.calls).toEqual([[["Lis"]]]);
      expect(text).toHaveBeenLastCalledWith("");
      expect(field()).toHaveValue("");
      expect(seen()).toEqual(CITIES);
      expect(active()).toBe("Lisbon");
      type("acc");
      pointer(item("Accra"));
      expect(chosen).toHaveBeenLastCalledWith(["Lis", "Acc"]);
      expect(chips()).toEqual(["Lisbon", "Accra"]);
      expect(panel()).toBeVisible();
    });

    it("the chosen stay in the list with a check, and choosing one again removes it", () => {
      render(<Several defaultValue={["Lim", "Han"]} defaultOpen />);
      expect(screen.getByRole("listbox")).toHaveAttribute("aria-multiselectable", "true");
      expect(item("Hanoi")).toHaveAttribute("aria-selected", "true");
      pointer(item("Hanoi"));
      expect(chips()).toEqual(["Lima"]);
      expect(item("Hanoi")).toHaveAttribute("aria-selected", "false");
    });

    it("Escape and a press outside close it, and half a word goes", () => {
      render(
        <div>
          <Several defaultValue={["Lim"]} />
          <p>Outside</p>
        </div>,
      );
      type("ha");
      press("Escape");
      expect(panel()).toBeNull();
      type("ha");
      pointer(screen.getByText("Outside"));
      expect(panel()).toBeNull();
      expect(field()).toHaveValue("");
      expect(chips()).toEqual(["Lima"]);
    });

    it("leaving it empty changes nothing, and a whole name counts as choosing, once", () => {
      const chosen = vi.fn();
      render(<Several defaultValue={["Lim"]} onValueChange={chosen} />);
      type("x");
      type("");
      leave();
      type("lima");
      leave();
      expect(chosen).not.toHaveBeenCalled();
      type("hanoi");
      leave();
      expect(chosen.mock.calls).toEqual([[["Lim", "Han"]]]);
    });

    it("a press anywhere in the frame is a press on the field, and a press on a button is not", () => {
      render(<Several defaultValue={["Lim", "Han"]} />);
      expect(fireEvent.mouseDown(frame())).toBe(false);
      expect(field()).toHaveFocus();
      pointer(frame());
      expect(panel()).toBeVisible();
      leave();
      expect(fireEvent.mouseDown(remove("Lima"))).toBe(false);
      pointer(remove("Lima"));
      expect(chips()).toEqual(["Hanoi"]);
      expect(panel()).toBeNull();
      expect(field()).not.toHaveFocus();
    });

    it("a button in the field removes with the list open, and it stays open", () => {
      render(<Several defaultValue={["Lim", "Han"]} />);
      act(() => field().focus());
      pointer(field());
      pointer(remove("Lima"));
      expect(panel()).toBeVisible();
      expect(field()).toHaveFocus();
    });

    it("Backspace takes the last one away, only from an empty text and not while it is held down", () => {
      render(<Several defaultValue={["Lim", "Han"]} />);
      type("a");
      field().setSelectionRange(0, 0);
      expect(press("Backspace")).toBe(true);
      type("");
      press("Backspace", { repeat: true });
      expect(chips()).toEqual(["Lima", "Hanoi"]);
      expect(press("Backspace")).toBe(false);
      expect(chips()).toEqual(["Lima"]);
    });

    it("Left and Right go through the chosen ones, and the Tab key goes past them", () => {
      render(<Several defaultValue={["Lim", "Han"]} />);
      const key = (name: string) => fireEvent.keyDown(document.activeElement!, { key: name });
      act(() => field().focus());
      key("ArrowLeft");
      expect(remove("Hanoi")).toHaveFocus();
      key("ArrowLeft");
      key("ArrowLeft");
      expect(remove("Lima")).toHaveFocus();
      key("ArrowRight");
      key("ArrowRight");
      expect(field()).toHaveFocus();
      expect(remove("Lima")).toHaveAttribute("tabindex", "-1");
    });

    it.each(["Delete", "Backspace", "Enter", " "])("%o on a chosen one removes it, and the focus goes to its neighbour, then to the field", (name) => {
      render(<Several defaultValue={["Lim", "Han", "Acc"]} />);
      const key = (more = {}) => fireEvent.keyDown(document.activeElement!, { key: name, ...more });
      act(() => remove("Hanoi").focus());
      key({ repeat: true });
      expect(chips()).toHaveLength(3);
      key();
      expect(remove("Accra")).toHaveFocus();
      key();
      expect(remove("Lima")).toHaveFocus();
      key();
      expect(chips()).toEqual([]);
      expect(field()).toHaveFocus();
    });

    it("in a text written right to left the arrows are the other way round", () => {
      render(
        <div style={{ direction: "rtl" }}>
          <Several defaultValue={["Lim"]} />
        </div>,
      );
      act(() => field().focus());
      press("ArrowRight");
      expect(remove("Lima")).toHaveFocus();
      fireEvent.keyDown(remove("Lima"), { key: "ArrowLeft" });
      expect(field()).toHaveFocus();
    });

    it("says how many are chosen, and each removal, also when nothing has the focus", () => {
      render(<Several defaultValue={["Lim", "Han"]} />);
      expect(told()).toBe("");
      expect(field()).toHaveAccessibleDescription("2 chosen");
      pointer(remove("Lima"));
      expect(told()).toBe("Lima removed, 1 chosen");
      type("acc");
      press("Enter");
      expect(told()).toBe("2 chosen");
    });

    it("in the client's words, beside a description of the client's", () => {
      render(
        <div>
          <p id="more">Mehr</p>
          <Several defaultValue={["Lim"]} input={{ "aria-describedby": "more", removeLabel: (w) => `${w} entfernen`, chosenLabel: (n, gone) => (gone ? `${gone} weg, ${n}` : `${n} gewählt`) }} />
        </div>,
      );
      expect(field()).toHaveAccessibleDescription("Mehr 1 gewählt");
      pointer(screen.getByRole("button", { name: "Lima entfernen" }));
      expect(told()).toBe("Lima weg, 0");
    });

    it("sends one value for each, under the same name, and a reset brings the first ones back", () => {
      render(
        <form>
          <Several name="city" defaultValue={["Lim", "Han"]} />
        </form>,
      );
      expect(sent()).toEqual([["city", "Lim"], ["city", "Han"]]);
      pointer(remove("Lima"));
      expect(sent()).toEqual([["city", "Han"]]);
      act(() => document.querySelector("form")!.reset());
      expect(chips()).toEqual(["Lima", "Hanoi"]);
    });

    it("a required one stops the form only while nothing is chosen", () => {
      render(
        <form>
          <Several required defaultValue={["Lim"]} />
        </form>,
      );
      const ok = () => document.querySelector("form")!.checkValidity();
      expect(ok()).toBe(true);
      expect(field()).toHaveAttribute("aria-required", "true");
      pointer(remove("Lima"));
      expect(ok()).toBe(false);
    });

    it.each([
      ["disabled", { disabled: true }],
      ["read-only", { input: { readOnly: true } }],
    ])("%s: the chosen are there, and nothing takes them away", (_, more) => {
      render(<Several defaultValue={["Lim"]} {...more} />);
      expect(chips()).toEqual(["Lima"]);
      expect(screen.queryByRole("button")).toBeNull();
      pointer(frame());
      press("Backspace");
      expect(chips()).toEqual(["Lima"]);
      expect(panel()).toBeNull();
    });

    it("a list its owner holds stays until the owner changes it", () => {
      const chosen = vi.fn();
      const { rerender } = render(<Several value={["Lim"]} onValueChange={chosen} />);
      pointer(remove("Lima"));
      expect(chosen).toHaveBeenCalledWith([]);
      expect(chips()).toEqual(["Lima"]);
      rerender(<Several value={[]} onValueChange={chosen} />);
      expect(chips()).toEqual([]);
    });

    it("keeps the words of one that has left the list, and shows the value of one it never knew", () => {
      const { rerender } = render(<Several filter={false} defaultValue={["Lim", "zz"]} />);
      rerender(<Several filter={false} defaultValue={["Lim", "zz"]} items={["Accra"]} />);
      expect(chips()).toEqual(["Lima", "zz"]);
    });

    it("the panel's name and place come from the field", () => {
      render(<Several defaultValue={["Lim"]} />);
      type("a");
      expect(screen.getByRole("listbox")).toHaveAttribute("aria-label", "Cities");
      expect(panel()!.style.getPropertyValue("--beside")).toBe(`${frame().getBoundingClientRect().width}px`);
    });
  });

  it("the value's type follows `multiple`", () => {
    const one = <Combobox value="a" onValueChange={(value) => value?.toUpperCase()} />;
    const several = <Combobox multiple value={["a"]} onValueChange={(value) => value.join()} />;
    // @ts-expect-error a list needs `multiple`
    const wrong = <Combobox value={["a"]} />;
    // @ts-expect-error and `multiple` needs a list
    const alsoWrong = <Combobox multiple value="a" />;
    expect([one, several, wrong, alsoWrong]).toHaveLength(4);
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
