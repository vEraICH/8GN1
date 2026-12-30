import * as React from "react";
import { act, configure, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { givePopover } from "../../lib/testing/give-popover";
import { Button } from "../button/button";
import { ConfirmDialog } from "../confirm-dialog/confirm-dialog";
import { Density } from "../density/density";
import { Dialog, DialogContent, DialogTitle } from "../dialog/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "../popover/popover";
import { Switch } from "../switch/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  type DropdownMenuContentProps,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuItemIndicator,
  DropdownMenuLabel,
  type DropdownMenuProps,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSwitchItem,
  DropdownMenuTrigger,
  MENU_PANEL_CLASS,
} from "./dropdown-menu";

// As every developer runs it: React does each effect twice when a part comes. The focus must not be moved by the second one.
beforeAll(() => configure({ reactStrictMode: true }));
afterAll(() => configure({ reactStrictMode: false }));

const menu = () => screen.queryByRole("menu", { hidden: true });
const button = (name = "Actions") => screen.getByRole("button", { name, hidden: true });
const item = (name: string) => ["menuitem", "menuitemradio", "menuitemcheckbox"].flatMap((role) => screen.queryAllByRole(role, { name, hidden: true }))[0]!;
const closed = () => waitFor(() => expect(menu()).toBeNull());
const rest = () => act(() => new Promise((done) => setTimeout(done, 20)));
/** Which items are lit. There is never more than one, and it is the one with the focus. */
const lit = () => [...document.querySelectorAll("[data-highlighted]")].map((el) => el.textContent);
/** The pointer arrives there. Browsers also send this when a list scrolls under one that is at rest: then it has not moved. */
const point = (el: HTMLElement, clientX: number, clientY: number, { type = "pointermove", by = 1, pointerType = "mouse" } = {}) => {
  const event = new MouseEvent(type, { bubbles: true, clientX, clientY });
  for (const [name, value] of Object.entries({ movementX: by, movementY: by, pointerType })) Object.defineProperty(event, name, { value });
  fireEvent(el, event);
};
const held = (key: string) => fireEvent.keyDown(document.activeElement!, { key, repeat: true });

const Menu = ({ content, children, onSelect, ...root }: DropdownMenuProps & { content?: Partial<DropdownMenuContentProps>; onSelect?: (event: Event) => void }) => (
  <>
    <button type="button">Before</button>
    <p>Empty place</p>
    <DropdownMenu {...root}>
      <DropdownMenuTrigger asChild>
        <Button>Actions</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent {...content}>
        {children ?? (
          <>
            <DropdownMenuItem onSelect={onSelect}>Rename</DropdownMenuItem>
            <DropdownMenuItem onSelect={onSelect} disabled>
              Move
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onSelect}>Duplicate</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onSelect} variant="destructive">
              Delete
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
    <button type="button">After</button>
  </>
);

describe.each([
  ["with the browser's own popover", true],
  ["in a browser without it", false],
] as const)("DropdownMenu %s", (_name, has) => {
  let takeAway = () => {};
  beforeEach(() => {
    if (has) takeAway = givePopover();
    else expect("showPopover" in HTMLElement.prototype).toBe(false);
  });
  afterEach(() => {
    takeAway();
    takeAway = () => {};
  });

  describe("opening", () => {
    it.each([
      ["{Enter}", "Rename"],
      [" ", "Rename"],
      ["{ArrowDown}", "Rename"],
      ["{ArrowUp}", "Delete"],
    ])("by the key %j it has the focus on %s", async (key, name) => {
      const told = vi.fn();
      render(<Menu onOpenChange={told} />);
      act(() => button().focus());
      await userEvent.keyboard(key);
      expect(item(name)).toHaveFocus();
      expect(lit()).toEqual([name]);
      expect(told.mock.calls).toEqual([[true]]);
    });

    it("by a press lights nothing, and the keys go on from there", async () => {
      render(<Menu />);
      await userEvent.click(button());
      expect(menu()).toHaveFocus();
      expect(lit()).toEqual([]);
      await userEvent.keyboard("{ArrowDown}");
      expect(item("Rename")).toHaveFocus();
    });

    it("by a press, up goes to the last item", async () => {
      render(<Menu />);
      await userEvent.click(button());
      await userEvent.keyboard("{ArrowUp}");
      expect(item("Delete")).toHaveFocus();
    });

    it("by a key, and then by a press, does not remember the key", async () => {
      render(<Menu />);
      act(() => button().focus());
      await userEvent.keyboard("{ArrowUp}{Escape}");
      await closed();
      await userEvent.click(button());
      expect(menu()).toHaveFocus();
    });

    it("leaves a key with Ctrl, Cmd or Alt to the browser", () => {
      render(<Menu />);
      for (const more of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }]) expect(fireEvent.keyDown(button(), { key: "ArrowDown", ...more })).toBe(true);
      expect(menu()).toBeNull();
    });

    it("does not happen when the client prevents it, or when the trigger is disabled", async () => {
      const { unmount } = render(
        <DropdownMenu>
          <DropdownMenuTrigger onClick={(event) => event.preventDefault()} onKeyDown={(event) => event.key === "ArrowDown" && event.preventDefault()}>
            Never
          </DropdownMenuTrigger>
          <DropdownMenuContent>Body</DropdownMenuContent>
        </DropdownMenu>,
      );
      await userEvent.click(button("Never"));
      await userEvent.keyboard("{ArrowDown}");
      expect(menu()).toBeNull();
      unmount();
      render(
        <DropdownMenu>
          <DropdownMenuTrigger disabled>Off</DropdownMenuTrigger>
          <DropdownMenuContent>Body</DropdownMenuContent>
        </DropdownMenu>,
      );
      await userEvent.click(button("Off"));
      expect(menu()).toBeNull();
    });

    it("sends no form", async () => {
      const sent = vi.fn((event: React.FormEvent) => event.preventDefault());
      render(
        <form onSubmit={sent}>
          <DropdownMenu>
            <DropdownMenuTrigger>Plain</DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>Rename</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </form>,
      );
      await userEvent.click(button("Plain"));
      await userEvent.click(item("Rename"));
      await closed();
      await userEvent.keyboard("{Enter}{Enter}");
      expect(sent).not.toHaveBeenCalled();
    });
  });

  describe("moving", () => {
    it("goes over a disabled item, and stops at both ends", async () => {
      render(<Menu />);
      act(() => button().focus());
      await userEvent.keyboard("{ArrowDown}{ArrowDown}");
      expect(lit()).toEqual(["Duplicate"]);
      await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
      expect(lit()).toEqual(["Delete"]);
      await userEvent.keyboard("{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}");
      expect(lit()).toEqual(["Rename"]);
      await userEvent.keyboard("{End}");
      expect(lit()).toEqual(["Delete"]);
      await userEvent.keyboard("{Home}");
      expect(lit()).toEqual(["Rename"]);
    });

    it("an item that becomes disabled while it is lit keeps the focus, and the keys go on from it", async () => {
      const Settings = () => {
        const [saving, setSaving] = React.useState(false);
        return (
          <Menu>
            <DropdownMenuItem>Rename</DropdownMenuItem>
            <DropdownMenuSwitchItem checked={saving} disabled={saving} onCheckedChange={() => setSaving(true)}>
              Show done
            </DropdownMenuSwitchItem>
            <DropdownMenuItem>Move</DropdownMenuItem>
            <DropdownMenuItem>Delete</DropdownMenuItem>
          </Menu>
        );
      };
      render(<Settings />);
      act(() => button().focus());
      const openAndTurn = () => userEvent.keyboard("{Enter}{ArrowDown} ");
      await openAndTurn();
      const setting = item("Show done");
      expect(setting).toHaveAttribute("aria-disabled", "true");
      // A browser takes the focus away from what loses its tab index. jsdom does not.
      expect(setting).toHaveAttribute("tabindex", "-1");
      expect(setting).toHaveFocus();
      expect(lit()).toEqual([]);
      await userEvent.keyboard("{Enter}");
      expect(setting).toHaveFocus();
      await userEvent.keyboard("{ArrowDown}");
      expect(lit()).toEqual(["Move"]);
      expect(setting).not.toHaveAttribute("tabindex");
    });

    it("up from an item that became disabled goes to the one before it, and at an end to the nearest", async () => {
      const List = ({ off }: { off: string }) => (
        <Menu open>
          {["One", "Two", "Three"].map((name) => (
            <DropdownMenuItem key={name} disabled={name === off}>
              {name}
            </DropdownMenuItem>
          ))}
        </Menu>
      );
      const { rerender } = render(<List off="" />);
      const steps = async (name: string, key: string) => {
        rerender(<List off="" />);
        act(() => item(name).focus());
        rerender(<List off={name} />);
        await userEvent.keyboard(key);
        return lit()[0];
      };
      expect(await steps("Two", "{ArrowUp}")).toBe("One");
      expect(await steps("One", "{ArrowUp}")).toBe("Two");
      expect(await steps("Three", "{ArrowDown}")).toBe("Two");
    });

    it("an item that goes away gives the focus to the menu, and the keys go on", async () => {
      const Item = () => {
        const [there, setThere] = React.useState(true);
        const choose = (event: Event) => {
          event.preventDefault();
          setThere(false);
        };
        return there ? <DropdownMenuItem onSelect={choose}>Remove the filter</DropdownMenuItem> : null;
      };
      render(
        <Menu>
          <DropdownMenuGroup>
            <Item />
          </DropdownMenuGroup>
          <DropdownMenuItem>Rename</DropdownMenuItem>
        </Menu>,
      );
      act(() => button().focus());
      await userEvent.keyboard("{Enter}{Enter}");
      expect(item("Remove the filter")).toBeUndefined();
      await waitFor(() => expect(menu()).toHaveFocus());
      await userEvent.keyboard("{ArrowDown}");
      expect(lit()).toEqual(["Rename"]);
    });

    it("the pointer moves the same light as the keys", async () => {
      render(<Menu />);
      act(() => button().focus());
      await userEvent.keyboard("{ArrowDown}");
      point(item("Delete"), 5, 50);
      expect(lit()).toEqual(["Delete"]);
      await userEvent.keyboard("{ArrowUp}");
      expect(lit()).toEqual(["Duplicate"]);
      point(item("Move"), 5, 20);
      expect(lit()).toEqual([]);
      point(item("Rename"), 5, 10);
      expect(lit()).toEqual(["Rename"]);
      // React hears `pointerleave` as `pointerout` to something outside.
      point(item("Rename"), 500, 10, { type: "pointerout" });
      expect(lit()).toEqual([]);
      expect(menu()).toHaveFocus();
    });

    it("a list that scrolls under a pointer at rest lights nothing, and neither does a finger", async () => {
      render(<Menu />);
      act(() => button().focus());
      await userEvent.keyboard("{ArrowDown}");
      point(item("Delete"), 5, 10, { by: 0 }); // it was there when the menu opened
      expect(lit()).toEqual(["Rename"]);
      point(item("Duplicate"), 5, 10);
      expect(lit()).toEqual(["Rename"]);
      point(item("Duplicate"), 5, 10, { type: "pointerout" });
      expect(lit()).toEqual(["Rename"]);
      point(item("Delete"), 9, 9, { pointerType: "touch" });
      expect(lit()).toEqual(["Rename"]);
    });
  });

  describe("typing", () => {
    const Countries = () => (
      <Menu>
        {["Åland", "Austria", "Brazil", "New Zealand", "Niger"].map((name) => (
          <DropdownMenuItem key={name}>{name}</DropdownMenuItem>
        ))}
        <DropdownMenuItem disabled>Nepal</DropdownMenuItem>
        <DropdownMenuItem textValue="Zambia">Flag of Zambia</DropdownMenuItem>
      </Menu>
    );
    const open = async () => {
      render(<Countries />);
      await userEvent.click(button());
    };

    it.each([
      ["b", "Brazil"],
      ["al", "Åland"],
      ["AU", "Austria"],
      ["ni", "Niger"],
      ["new z", "New Zealand"],
      ["z", "Flag of Zambia"],
    ])("%j finds %s", async (letters, name) => {
      await open();
      await userEvent.keyboard(letters);
      expect(lit()).toEqual([name]);
    });

    it("the same letter again goes on to the next, and round", async () => {
      await open();
      await userEvent.keyboard("a");
      expect(lit()).toEqual(["Åland"]);
      await userEvent.keyboard("a");
      expect(lit()).toEqual(["Austria"]);
      await userEvent.keyboard("a");
      expect(lit()).toEqual(["Åland"]);
    });

    it("the space key right after the letters chooses what they found", async () => {
      const told = vi.fn();
      render(<Menu onSelect={told} />);
      await userEvent.click(button());
      await userEvent.keyboard("dup ");
      await closed();
      expect(told).toHaveBeenCalledOnce();
    });

    it("letters that find nothing leave the light where it is", async () => {
      await open();
      await userEvent.keyboard("bx");
      expect(lit()).toEqual(["Brazil"]);
    });

    it("begins anew after a second", async () => {
      await open();
      const type = (key: string, timeStamp: number) => {
        const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
        Object.defineProperty(event, "timeStamp", { value: timeStamp });
        fireEvent(document.activeElement!, event);
      };
      type("b", 5000);
      type("n", 5500);
      expect(lit()).toEqual(["Brazil"]); // "bn"
      type("n", 6600);
      expect(lit()).toEqual(["New Zealand"]);
    });

    it("leaves a shortcut of the browser alone", async () => {
      await open();
      expect(fireEvent.keyDown(document.activeElement!, { key: "b", ctrlKey: true })).toBe(true);
      expect(lit()).toEqual([]);
    });
  });

  describe("closing", () => {
    it("Escape closes it once, and the focus goes back to the trigger", async () => {
      const told = vi.fn();
      render(<Menu onOpenChange={told} />);
      await userEvent.click(button());
      await userEvent.keyboard("{Escape}");
      await closed();
      expect(button()).toHaveFocus();
      expect(told.mock.calls).toEqual([[true], [false]]);
    });

    // The test tool counts from the item, and a browser from what has the focus: so here only what the browser finds.
    // Real browsers are asked in research/overlays.
    it.each([false, true])("Tab closes it, and the browser goes on from the trigger (back: %s)", async (shiftKey) => {
      render(<Menu />);
      act(() => button().focus());
      await userEvent.keyboard("{Enter}");
      expect(fireEvent.keyDown(document.activeElement!, { key: "Tab", shiftKey })).toBe(true);
      expect(button()).toHaveFocus();
      act(() => button(shiftKey ? "Before" : "After").focus());
      await closed();
      expect(button(shiftKey ? "Before" : "After")).toHaveFocus();
    });

    it("a second press on the trigger closes it, and a third opens it again", async () => {
      const told = vi.fn();
      render(<Menu onOpenChange={told} />);
      await userEvent.click(button());
      await userEvent.click(button());
      await closed();
      expect(button()).toHaveFocus();
      await userEvent.click(button());
      expect(menu()).toBeInTheDocument();
      expect(told.mock.calls).toEqual([[true], [false], [true]]);
    });

    it("a press outside closes it once, does its own work, and the focus is not pulled back", async () => {
      const told = vi.fn();
      const pressed = vi.fn();
      render(<Menu onOpenChange={told} />);
      screen.getByText("Empty place").addEventListener("click", pressed);
      await userEvent.click(button());
      await userEvent.click(screen.getByText("Empty place"));
      await closed();
      expect(button()).not.toHaveFocus();
      expect(told.mock.calls).toEqual([[true], [false]]);
      expect(pressed).toHaveBeenCalledOnce();
      await userEvent.click(button());
      await userEvent.click(button("After"));
      await closed();
      expect(button("After")).toHaveFocus();
      expect(told.mock.calls).toEqual([[true], [false], [true], [false]]);
    });

    it("a finger that scrolls does not close it", async () => {
      render(<Menu />);
      await userEvent.click(button());
      fireEvent.pointerDown(screen.getByText("Empty place"));
      fireEvent.pointerCancel(screen.getByText("Empty place"));
      fireEvent.scroll(window);
      await rest();
      expect(menu()).toHaveAttribute("data-state", "open");
    });

    it("a press that starts in it and ends outside does not close it", async () => {
      render(<Menu />);
      await userEvent.click(button());
      fireEvent.pointerDown(item("Rename"));
      fireEvent.pointerUp(screen.getByText("Empty place"));
      await rest();
      expect(menu()).toHaveAttribute("data-state", "open");
    });

    it("Escape is heard by the menu alone, and belongs to the keyboard of a language while that composes", async () => {
      const others = vi.fn();
      document.addEventListener("keydown", others, true);
      render(<Menu />);
      await userEvent.click(button());
      fireEvent.keyDown(document.activeElement!, { key: "Escape", isComposing: true });
      await rest();
      expect(menu()).toHaveAttribute("data-state", "open");
      others.mockClear();
      fireEvent.keyDown(document.activeElement!, { key: "Escape" });
      await closed();
      expect(others).not.toHaveBeenCalled();
      document.removeEventListener("keydown", others, true);
    });

    it("the focus that leaves it closes it", async () => {
      render(<Menu />);
      await userEvent.click(button());
      act(() => button("After").focus());
      await closed();
      expect(button("After")).toHaveFocus();
    });

    it("an owner may open it, close it and keep it open", async () => {
      const wish = vi.fn();
      const { rerender } = render(<Menu open={false} onOpenChange={wish} />);
      await userEvent.click(button());
      expect(wish.mock.calls).toEqual([[true]]);
      expect(menu()).toBeNull();
      rerender(<Menu open onOpenChange={wish} />);
      expect(menu()).toHaveFocus();
      await userEvent.keyboard("{Escape}");
      expect(wish.mock.calls).toEqual([[true], [false]]);
      await rest();
      expect(menu()).toHaveAttribute("data-state", "open");
      rerender(<Menu open={false} onOpenChange={wish} />);
      await closed();
      expect(button()).toHaveFocus();
    });
  });

  describe("choosing", () => {
    it.each(["click", "{Enter}", " "])("by %j runs onSelect once and closes, and the focus goes back", async (how) => {
      const chosen = vi.fn();
      const told = vi.fn();
      render(<Menu onSelect={chosen} onOpenChange={told} />);
      act(() => button().focus());
      await userEvent.keyboard("{ArrowUp}");
      if (how === "click") await userEvent.click(item("Delete"));
      else await userEvent.keyboard(how);
      await closed();
      expect(chosen).toHaveBeenCalledOnce();
      expect(told.mock.calls).toEqual([[true], [false]]);
      expect(button()).toHaveFocus();
    });

    it("stays open when the client moves the focus and prevents the event", async () => {
      const told = vi.fn();
      const choose = (event: Event) => {
        event.preventDefault();
        screen.getByRole("button", { name: "After", hidden: true }).focus();
      };
      render(<Menu onSelect={choose} onOpenChange={told} />);
      await userEvent.click(button());
      await userEvent.click(item("Rename"));
      expect(told.mock.calls).toEqual([[true]]);
    });

    it.each([
      ["a choice", () => userEvent.keyboard("{ArrowDown}{Enter}")],
      // Safari gives a button no focus when it is pressed.
      ["a press on the trigger", async () => void fireEvent.click(button())],
    ])("gives the focus back after an owner refused to close, and then %s closed it", async (_name, close) => {
      const Owner = () => {
        const [open, setOpen] = React.useState(false);
        const [busy, setBusy] = React.useState(true);
        return (
          <Menu open={open} onOpenChange={(next) => (next || !busy ? setOpen(next) : setBusy(false))}>
            <DropdownMenuItem>Rename</DropdownMenuItem>
          </Menu>
        );
      };
      render(<Owner />);
      await userEvent.click(button());
      const place = screen.getByText("Empty place");
      fireEvent.pointerDown(place);
      fireEvent.pointerUp(place);
      await rest();
      expect(button()).toHaveAttribute("aria-expanded", "true");
      await close();
      await closed();
      expect(button()).toHaveFocus();
    });

    it("asks an owner who refuses again at every press", async () => {
      const told = vi.fn();
      render(<Menu open onOpenChange={told} />);
      await userEvent.click(screen.getByText("Empty place"));
      await userEvent.click(screen.getByText("Empty place"));
      expect(told.mock.calls).toEqual([[false], [false]]);
    });

    it("does not choose when the client prevents `onClick`", async () => {
      const chosen = vi.fn();
      render(
        <Menu>
          <DropdownMenuItem onClick={(event) => event.preventDefault()} onSelect={chosen}>
            Rename
          </DropdownMenuItem>
        </Menu>,
      );
      await userEvent.click(button());
      await userEvent.click(item("Rename"));
      await userEvent.keyboard("{ArrowDown}{Enter}");
      expect(chosen).not.toHaveBeenCalled();
      expect(button()).toHaveAttribute("aria-expanded", "true");
    });

    it("stays open when the client prevents the event", async () => {
      render(<Menu onSelect={(event) => event.preventDefault()} />);
      await userEvent.click(button());
      await userEvent.click(item("Rename"));
      await rest();
      expect(menu()).toHaveAttribute("data-state", "open");
      expect(item("Rename")).toHaveFocus();
    });

    it("a disabled item does nothing", async () => {
      const chosen = vi.fn();
      render(<Menu onSelect={chosen} />);
      await userEvent.click(button());
      expect(item("Move")).toHaveAttribute("aria-disabled", "true");
      fireEvent.click(item("Move"));
      await rest();
      expect(chosen).not.toHaveBeenCalled();
      expect(menu()).toHaveAttribute("data-state", "open");
    });

    it("leaves the focus where the client puts it, and closes once", async () => {
      const told = vi.fn();
      render(<Menu onSelect={() => button("After").focus()} onOpenChange={told} />);
      await userEvent.click(button());
      await userEvent.click(item("Rename"));
      await closed();
      expect(button("After")).toHaveFocus();
      expect(told.mock.calls).toEqual([[true], [false]]);
    });

    it("leaves the focus to a field that the choice brings", async () => {
      const Rename = () => {
        const [on, setOn] = React.useState(false);
        return on ? <><input aria-label="Name" autoFocus /><Menu /></> : <Menu onSelect={() => setOn(true)} />;
      };
      render(<Rename />);
      await userEvent.click(button());
      await userEvent.click(item("Rename"));
      await closed();
      expect(screen.getByLabelText("Name")).toHaveFocus();
    });

    it("a disabled link is not followed, also with the middle button", async () => {
      const link = (disabled: boolean) => (
        <Menu open>
          <DropdownMenuItem asChild disabled={disabled}>
            <a href="#there">Settings</a>
          </DropdownMenuItem>
        </Menu>
      );
      const { rerender } = render(link(true));
      const middle = () => fireEvent(item("Settings"), new MouseEvent("auxclick", { bubbles: true, cancelable: true, button: 1 }));
      expect(fireEvent.click(item("Settings"))).toBe(false);
      expect(middle()).toBe(false);
      rerender(link(false));
      expect(middle()).toBe(true);
    });

    it("works with a link as the item", async () => {
      const followed = vi.fn((event: Event) => event.preventDefault());
      render(
        <Menu>
          <DropdownMenuItem asChild>
            <a href="#settings">Settings</a>
          </DropdownMenuItem>
        </Menu>,
      );
      act(() => button().focus());
      await userEvent.keyboard("{Enter}");
      expect(item("Settings").tagName).toBe("A");
      document.addEventListener("click", followed, { once: true });
      await userEvent.keyboard("{Enter}");
      expect(followed).toHaveBeenCalledOnce();
      await closed();
    });

    it("one of several: tells the value, and says which one it is", async () => {
      const change = vi.fn();
      render(
        <Menu>
          <DropdownMenuRadioGroup value="name" onValueChange={change}>
            {["name", "date"].map((value) => (
              <DropdownMenuRadioItem key={value} value={value}>
                {value}
                <DropdownMenuItemIndicator>✓</DropdownMenuItemIndicator>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </Menu>,
      );
      await userEvent.click(button());
      expect(screen.getAllByRole("menuitemradio", { hidden: true }).map((el) => [el.textContent, el.getAttribute("aria-checked")])).toEqual([["name✓", "true"], ["date", "false"]]);
      await userEvent.click(item("date"));
      await closed();
      expect(change.mock.calls).toEqual([["date"]]);
    });
  });

  describe("a key that is held down", () => {
    it.each(["Enter", " ", "ArrowDown", "ArrowUp"])("opens it once (%j), and chooses nothing", async (key) => {
      const chosen = vi.fn();
      const told = vi.fn();
      render(<Menu onSelect={chosen} onOpenChange={told} />);
      act(() => button().focus());
      fireEvent.keyDown(button(), { key });
      const at = lit();
      expect(at).toHaveLength(1);
      for (let n = 0; n < 5; n++) expect(held(key)).toBe(false);
      expect(lit()).toEqual(at);
      expect(chosen).not.toHaveBeenCalled();
      expect(told.mock.calls).toEqual([[true]]);
      fireEvent.keyUp(document.activeElement!, { key });
      await userEvent.keyboard("{Enter}");
      expect(chosen).toHaveBeenCalledOnce();
    });

    it("chooses once, and does not press what has the focus then", async () => {
      const chosen = vi.fn();
      const told = vi.fn();
      render(<Menu onSelect={chosen} onOpenChange={told} />);
      act(() => button().focus());
      await userEvent.keyboard("{ArrowDown}");
      fireEvent.keyDown(document.activeElement!, { key: "Enter" });
      await closed();
      expect(button()).toHaveFocus();
      for (let n = 0; n < 5; n++) expect(held("Enter")).toBe(false);
      expect(chosen).toHaveBeenCalledOnce();
      expect(told.mock.calls).toEqual([[true], [false]]);
    });

    it("an arrow goes on through the items", async () => {
      render(<Menu />);
      await userEvent.click(button());
      fireEvent.keyDown(document.activeElement!, { key: "ArrowDown" });
      held("ArrowDown");
      expect(lit()).toEqual(["Duplicate"]);
    });

    it("Escape closes the menu and not the Dialog around it", async () => {
      render(
        <Dialog defaultOpen>
          <DialogContent>
            <DialogTitle>Around</DialogTitle>
            <Menu />
          </DialogContent>
        </Dialog>,
      );
      await userEvent.click(button());
      fireEvent.keyDown(document.activeElement!, { key: "Escape" });
      await closed();
      for (let n = 0; n < 5; n++) held("Escape");
      await rest();
      expect(screen.getByRole("dialog", { name: "Around" })).toBeInTheDocument();
      fireEvent.keyUp(document.activeElement!, { key: "Escape" });
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("dialog", { name: "Around" })).toBeNull());
    });
  });

  describe("the switch item", () => {
    const Settings = ({ told, ...props }: { told: (next: boolean) => void; disabled?: boolean }) => {
      const [on, setOn] = React.useState(false);
      return (
        <Menu>
          <DropdownMenuSwitchItem checked={on} onCheckedChange={(next) => (setOn(next), told(next))} {...props}>
            Show done
          </DropdownMenuSwitchItem>
        </Menu>
      );
    };

    it.each(["click", "{Enter}", " "])("by %j turns, says so, and leaves the menu open", async (how) => {
      const told = vi.fn();
      render(<Settings told={told} />);
      act(() => button().focus());
      await userEvent.keyboard("{ArrowDown}");
      const it = screen.getByRole("menuitemcheckbox", { name: "Show done", hidden: true });
      const press = () => (how === "click" ? userEvent.click(it) : userEvent.keyboard(how));
      expect(it).toHaveAttribute("aria-checked", "false");
      await press();
      expect(it).toHaveAttribute("aria-checked", "true");
      await press();
      await rest();
      expect(told.mock.calls).toEqual([[true], [false]]);
      expect(menu()).toHaveAttribute("data-state", "open");
      expect(it).toHaveFocus();
    });

    it("turns once while the key is held", async () => {
      const told = vi.fn();
      render(<Settings told={told} />);
      act(() => button().focus());
      await userEvent.keyboard("{ArrowDown}");
      fireEvent.keyDown(document.activeElement!, { key: "Enter" });
      for (let n = 0; n < 5; n++) expect(held("Enter")).toBe(false);
      expect(told.mock.calls).toEqual([[true]]);
    });

    it("does nothing when it is disabled", async () => {
      const told = vi.fn();
      render(<Settings told={told} disabled />);
      await userEvent.click(button());
      fireEvent.click(item("Show done"));
      expect(told).not.toHaveBeenCalled();
    });

    it("looks as a Switch does", async () => {
      for (const on of [true, false]) {
        const { unmount } = render(
          <>
            <Switch label="Real" checked={on} onCheckedChange={() => {}} />
            <DropdownMenu defaultOpen>
              <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuSwitchItem checked={on} onCheckedChange={() => {}}>
                  Drawn
                </DropdownMenuSwitchItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>,
        );
        const real = screen.getByRole("switch", { hidden: true });
        const drawn = item("Drawn").lastElementChild!;
        const only = ["focus-ring", "touch-area"]; // what makes it a button
        const own = ["ms-2", "outline", "outline-transparent"]; // its place, and what is seen with forced colours
        // Nor what either says for forced colours only: the real one says it so, the drawn one with the see-through lines.
        const look = (el: Element, without: string[]) => [...el.classList].filter((name) => !without.includes(name) && !name.startsWith("forced-colors:")).sort();
        expect(look(drawn, own)).toEqual(look(real, only));
        expect(look(drawn.firstElementChild!, own)).toEqual(look(real.firstElementChild!, []));
        unmount();
      }
    });
  });

  describe("with other windows", () => {
    it("an item that opens a ConfirmDialog: the menu is gone, the dialog has the focus, and then the trigger", async () => {
      const Delete = () => {
        const [asking, setAsking] = React.useState(false);
        return (
          <>
            <Menu onSelect={() => setAsking(true)} />
            <ConfirmDialog open={asking} onOpenChange={setAsking} title="Delete it?" description="It is gone for good." confirmLabel="Delete it" cancelLabel="Keep it" onConfirm={() => {}} />
          </>
        );
      };
      render(<Delete />);
      act(() => button().focus());
      await userEvent.keyboard("{ArrowUp}{Enter}");
      await closed();
      const dialog = await screen.findByRole("dialog", { name: "Delete it?" });
      expect(dialog.contains(document.activeElement)).toBe(true);
      await userEvent.click(within(dialog).getByRole("button", { name: "Keep it" }));
      await waitFor(() => expect(button()).toHaveFocus());
    });

    it("a dialog that an item holds keeps its own keys", async () => {
      render(
        <Menu open>
          <DropdownMenuItem>Rename</DropdownMenuItem>
          <Dialog open>
            <DialogContent>
              <DialogTitle>Inside</DialogTitle>
              <input aria-label="New name" />
            </DialogContent>
          </Dialog>
        </Menu>,
      );
      const field = screen.getByLabelText("New name");
      act(() => field.focus());
      await userEvent.type(field, "r x");
      expect(field).toHaveValue("r x");
      expect(field).toHaveFocus();
    });

    it("in a Dialog it lies in the Dialog, and the first Escape closes the menu alone", async () => {
      render(
        <Dialog defaultOpen>
          <DialogContent>
            <DialogTitle>Around</DialogTitle>
            <Menu />
          </DialogContent>
        </Dialog>,
      );
      const around = () => screen.queryByRole("dialog", { name: "Around" });
      await userEvent.click(button());
      expect(around()!.contains(menu())).toBe(true);
      await userEvent.keyboard("{Escape}");
      await closed();
      expect(around()).toBeInTheDocument();
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(around()).toBeNull());
    });

    it("in a Dialog, Tab tells the client once that the menu closed, also from its last control", async () => {
      const told = vi.fn();
      render(
        <Dialog defaultOpen>
          <DialogContent>
            <DialogTitle>Around</DialogTitle>
            <input aria-label="First" />
            <DropdownMenu onOpenChange={told}>
              <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem>Rename</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </DialogContent>
        </Dialog>,
      );
      act(() => button().focus());
      await userEvent.keyboard("{Enter}");
      await userEvent.tab();
      await closed();
      expect(screen.getByLabelText("First")).toHaveFocus();
      expect(told.mock.calls).toEqual([[true], [false]]);
    });

    it("in a Popover a choice closes the menu alone", async () => {
      const chosen = vi.fn();
      render(
        <Popover>
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent aria-label="Around">
            <Menu onSelect={chosen} />
          </PopoverContent>
        </Popover>,
      );
      await userEvent.click(button("Open"));
      await userEvent.click(button());
      await userEvent.click(item("Rename"));
      await closed();
      expect(chosen).toHaveBeenCalledOnce();
      expect(screen.getByRole("dialog", { name: "Around", hidden: true })).toHaveAttribute("data-state", "open");
    });

    it("takes the density of the region its trigger is in", async () => {
      render(
        <Density value="comfortable">
          <Menu />
        </Density>,
      );
      await userEvent.click(button());
      expect(menu()!.closest("[data-density]")).toHaveAttribute("data-density", "comfortable");
    });

    it("leaves the page as it was when it is gone", async () => {
      render(<Menu />);
      const before = document.body.innerHTML;
      await userEvent.click(button());
      await userEvent.keyboard("{Escape}");
      await closed();
      expect(document.body.innerHTML).toBe(before);
    });
  });

  describe("what a screen reader is told", () => {
    it("a menu that has the name of its trigger", async () => {
      render(<Menu />);
      expect(button()).toHaveAttribute("aria-haspopup", "menu");
      expect(button()).toHaveAttribute("aria-expanded", "false");
      expect(button()).not.toHaveAttribute("aria-controls");
      await userEvent.click(button());
      expect(button()).toHaveAttribute("aria-expanded", "true");
      expect(button()).toHaveAttribute("aria-controls", menu()!.id);
      expect(screen.getByRole("menu", { name: "Actions", hidden: true })).toBeInTheDocument();
      expect(screen.getByRole("separator", { hidden: true })).toBeInTheDocument();
    });

    it("also when the trigger has an id of its own, or the menu a name", async () => {
      const { unmount } = render(
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button id="mine" aria-label="Status: To do">
              To do
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>Body</DropdownMenuContent>
        </DropdownMenu>,
      );
      await userEvent.click(button("Status: To do"));
      expect(screen.getByRole("menu", { name: "Status: To do", hidden: true })).toBeInTheDocument();
      unmount();
      render(<Menu content={{ "aria-label": "For this file" }} />);
      await userEvent.click(button());
      expect(screen.getByRole("menu", { name: "For this file", hidden: true })).toBeInTheDocument();
    });

    it("groups with their label, in them or right before them", async () => {
      render(
        <Menu>
          <DropdownMenuGroup>
            <DropdownMenuLabel>File</DropdownMenuLabel>
            <DropdownMenuItem>Rename</DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuLabel>Sort by</DropdownMenuLabel>
          <DropdownMenuRadioGroup value="name">
            <DropdownMenuRadioItem value="name">Name</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuGroup>
            <DropdownMenuItem>Delete</DropdownMenuItem>
          </DropdownMenuGroup>
        </Menu>,
      );
      await userEvent.click(button());
      const groups = screen.getAllByRole("group", { hidden: true });
      expect(groups).toHaveLength(3);
      expect(groups[0]).toHaveAccessibleName("File");
      expect(groups[1]).toHaveAccessibleName("Sort by");
      expect(groups[2]).not.toHaveAttribute("aria-labelledby");
    });
  });

  it("stands beside its trigger", async () => {
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1000); // jsdom's window has no width
    render(<Menu content={{ align: "start", sideOffset: 6 }} />);
    button().getBoundingClientRect = () => new DOMRect(40, 100, 80, 30);
    HTMLDivElement.prototype.getBoundingClientRect = function () {
      return new DOMRect(Number.parseFloat(this.style.left), Number.parseFloat(this.style.top));
    };
    await userEvent.click(button());
    delete (HTMLDivElement.prototype as Partial<HTMLDivElement>).getBoundingClientRect;
    expect(menu()).toHaveStyle({ left: "40px", top: "136px" });
    expect(menu()).toHaveAttribute("data-side", "bottom");
    vi.restoreAllMocks();
  });

  it("logs nothing while it opens, chooses and closes", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <React.StrictMode>
        <Menu />
      </React.StrictMode>,
    );
    await userEvent.click(button());
    await userEvent.click(item("Rename"));
    await closed();
    await userEvent.keyboard("{Enter}{Escape}");
    await closed();
    expect(errors.mock.calls).toEqual([]);
    errors.mockRestore();
  });
});

describe("its elements", () => {
  it("wear the look of a floating surface and no number of their own", async () => {
    render(<Menu />);
    await userEvent.click(button());
    expect(menu()).toHaveClass("corner-md", "border", "border-border", "shadow-overlay", "p-1");
    expect(MENU_PANEL_CLASS).toContain("corner-md");
    expect(item("Rename")).toHaveClass("corner-sm", "text-small", "role-default", "max-sm:min-h-12");
    expect(item("Delete")).toHaveClass("text-danger");
    // With forced colours only the lit item has a frame.
    expect(item("Rename")).toHaveClass("outline-none", "focus:outline-hidden");
    expect(item("Rename")).not.toHaveClass("outline-hidden");
    for (const el of [menu()!, ...menu()!.querySelectorAll("*")]) expect(el.className).not.toMatch(/\[\d|rounded-\[|text-sm\b|border-border-strong/);
  });

  it("have their names, and take the client's attributes, class and ref", () => {
    const refs = [0, 1, 2, 3, 4, 5, 6, 7].map(() => React.createRef<HTMLDivElement>());
    render(
      <DropdownMenu open>
        <DropdownMenuTrigger data-testid="trigger">Open</DropdownMenuTrigger>
        <DropdownMenuContent ref={refs[0]} className="mt-1" title="t">
          <DropdownMenuGroup ref={refs[1]} title="t">
            <DropdownMenuLabel ref={refs[2]} className="mt-1" title="t" />
            <DropdownMenuItem ref={refs[3]} className="mt-1" title="t" />
          </DropdownMenuGroup>
          <DropdownMenuSeparator ref={refs[4]} className="mt-1" title="t" />
          <DropdownMenuRadioGroup ref={refs[5]} title="t">
            <DropdownMenuRadioItem ref={refs[6]} className="mt-1" title="t" value="a" />
          </DropdownMenuRadioGroup>
          <DropdownMenuSwitchItem ref={refs[7]} className="mt-1" title="t" checked onCheckedChange={() => {}} />
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    expect(screen.getByTestId("trigger")).toHaveAttribute("data-8gn1-dropdown-menu-trigger", "");
    ["content", "group", "label", "item", "separator", "radio-group", "radio-item", "switch-item"].forEach((name, i) => {
      expect(refs[i]!.current).toHaveAttribute(`data-8gn1-dropdown-menu-${name}`, "");
      expect(refs[i]!.current).toHaveAttribute("title", "t");
      if (!name.endsWith("group")) expect(refs[i]!.current).toHaveClass("mt-1");
    });
  });
});

it("stays in the page until its closing movement has ended", async () => {
  const takeAway = givePopover();
  let end = () => {};
  (HTMLElement.prototype as unknown as { getAnimations: () => unknown }).getAnimations = () => [{ finished: new Promise<void>((done) => (end = done)) }];
  render(<Menu />);
  await userEvent.click(button());
  await userEvent.click(item("Rename"));
  expect(menu()).toHaveAttribute("data-state", "closed");
  expect(button()).toHaveFocus();
  await act(async () => end());
  await closed();
  takeAway();
});

it("says so when a part stands outside DropdownMenu", () => {
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => render(<DropdownMenuItem>Rename</DropdownMenuItem>)).toThrow("<DropdownMenuItem> must be inside <DropdownMenu>.");
  errors.mockRestore();
});

describe("an item's detail", () => {
  const described = (el: HTMLElement) =>
    (el.getAttribute("aria-describedby") ?? "")
      .split(" ")
      .filter(Boolean)
      .map((id) => document.getElementById(id)!.textContent);
  const detailOf = (el: HTMLElement) => el.querySelector("[data-8gn1-dropdown-menu-detail]");
  const open = (children: React.ReactNode) =>
    render(
      <DropdownMenu open>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>{children}</DropdownMenuContent>
      </DropdownMenu>,
    );
  const star = <svg data-testid="icon" />;

  it("is the description of each kind of item, and no part of its name", () => {
    open(
      <>
        <DropdownMenuItem detail="A copy beside it">Duplicate</DropdownMenuItem>
        <DropdownMenuSwitchItem checked onCheckedChange={() => {}} detail="Closed this month">
          Finished
        </DropdownMenuSwitchItem>
        <DropdownMenuRadioGroup value="a">
          <DropdownMenuRadioItem value="a" detail="One row each">
            Person
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </>,
    );
    for (const [name, detail] of [["Duplicate", "A copy beside it"], ["Finished", "Closed this month"], ["Person", "One row each"]] as const) {
      expect(described(item(name))).toEqual([detail]);
      expect(detailOf(item(name))).toHaveAttribute("aria-hidden", "true");
      expect(detailOf(item(name))).toHaveClass("text-caption", "role-subtle", "max-sm:text-body");
      expect(item(name)).not.toHaveAttribute("detail");
      expect(item(name)).toHaveClass("items-start");
    }
  });

  it("leaves an item without one, or with an empty one, as it was", () => {
    open(
      <>
        <DropdownMenuItem>
          {star}Rename
        </DropdownMenuItem>
        <DropdownMenuItem detail="">
          {star}Empty
        </DropdownMenuItem>
        <DropdownMenuSwitchItem checked onCheckedChange={() => {}} detail="">
          Wide
        </DropdownMenuSwitchItem>
      </>,
    );
    for (const name of ["Rename", "Empty"]) {
      expect([...item(name).childNodes].map((node) => node.nodeName)).toEqual(["svg", "#text"]);
      expect(item(name)).toHaveClass("items-center");
      expect(item(name)).not.toHaveAttribute("aria-describedby");
    }
    expect(item("Wide").children).toHaveLength(2);
    expect(item("Wide")).not.toHaveAttribute("aria-describedby");
    expect(detailOf(menu()!)).toBeNull();
  });

  it("keeps the client's own description beside it", () => {
    open(
      <>
        <p id="note">Kept</p>
        <DropdownMenuItem aria-describedby="note" detail="Ours">
          Both
        </DropdownMenuItem>
        <DropdownMenuItem aria-describedby="note">Theirs</DropdownMenuItem>
        <DropdownMenuItem asChild detail="Ours">
          <a href="#a" aria-describedby="note">
            Link with its own
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild aria-describedby="note" detail="Ours">
          <a href="#b">Link in a described item</a>
        </DropdownMenuItem>
        <DropdownMenuSwitchItem checked onCheckedChange={() => {}} aria-describedby="note">
          Their switch
        </DropdownMenuSwitchItem>
        <DropdownMenuRadioItem value="a" aria-describedby="note">
          Their value
        </DropdownMenuRadioItem>
      </>,
    );
    expect(described(item("Both"))).toEqual(["Kept", "Ours"]);
    expect(described(item("Theirs"))).toEqual(["Kept"]);
    expect(described(item("Link with its own"))).toEqual(["Kept", "Ours"]);
    expect(described(item("Link in a described item"))).toEqual(["Kept", "Ours"]);
    expect(described(item("Their switch"))).toEqual(["Kept"]);
    expect(described(item("Their value"))).toEqual(["Kept"]);
  });

  it("goes into the link when the item is one, and the link keeps what it was given", async () => {
    const clicked = vi.fn((event: React.MouseEvent) => event.preventDefault());
    const ref = React.createRef<HTMLAnchorElement>();
    open(
      <DropdownMenuItem asChild detail="Opens the guide">
        <a href="#guide" ref={ref} onClick={clicked}>
          {star}Guide
        </a>
      </DropdownMenuItem>,
    );
    const link = item("Guide");
    expect(link.tagName).toBe("A");
    expect(ref.current).toBe(link);
    expect(described(link)).toEqual(["Opens the guide"]);
    expect(link).toContainElement(screen.getByTestId("icon"));
    await userEvent.click(link);
    expect(clicked).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["an svg and words", [<svg key="i" data-testid="icon" />, "Words"], true],
    ["an icon of the app's own and words", [<Star key="i" />, "Words"], true],
    ["an svg and wrapped words", [<svg key="i" data-testid="icon" />, <span key="w">Words</span>], true],
    ["a picture and wrapped words", [<img key="i" data-testid="icon" alt="" />, <span key="w">Words</span>], true],
    ["an icon and words that begin with a number", [<Star key="i" />, 3, " files"], true],
    ["words that begin with a marked number", [<strong key="s">{3}</strong>, " files"], false],
    ["words that begin with a marked one", [<strong key="s">Words</strong>, " and more"], false],
    ["wrapped words and a shortcut", [<span key="w">Words</span>, <span key="s">K</span>], false],
    ["one element alone", <Star />, false],
  ])("with %s, stands under the words", (_case, children, apart) => {
    open(
      <DropdownMenuItem detail="Under" data-testid="item">
        {children}
      </DropdownMenuItem>,
    );
    const row = detailOf(screen.getByTestId("item"))!.previousElementSibling!;
    // An icon stands in a place of its own, before the column of the words and the detail.
    expect(screen.getByTestId("item").children).toHaveLength(apart ? 2 : 1);
    if (apart) expect(row).not.toContainElement(screen.getByTestId("icon"));
  });

  it("is not what typing finds an item by", async () => {
    render(
      <Menu>
        <DropdownMenuItem detail="ide the rest">
          <span>Ab</span>
        </DropdownMenuItem>
        <DropdownMenuItem>Abide</DropdownMenuItem>
      </Menu>,
    );
    await userEvent.click(button());
    // "abi" runs from the first item's words into its detail.
    await userEvent.keyboard("abi");
    expect(item("Abide")).toHaveFocus();
  });

  it("comes and goes while the menu is open, and the focus stays", async () => {
    const Turn = () => {
      const [on, setOn] = React.useState(false);
      return (
        <DropdownMenuSwitchItem checked={on} onCheckedChange={setOn} detail={on ? "Now shown" : undefined}>
          Plans
        </DropdownMenuSwitchItem>
      );
    };
    render(
      <Menu>
        <Turn />
      </Menu>,
    );
    act(() => button().focus());
    await userEvent.keyboard("{Enter}{Enter}");
    expect(described(item("Plans"))).toEqual(["Now shown"]);
    expect(item("Plans")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(item("Plans")).not.toHaveAttribute("aria-describedby");
    expect(item("Plans")).toHaveFocus();
  });
});

function Star() {
  return <svg data-testid="icon" />;
}
