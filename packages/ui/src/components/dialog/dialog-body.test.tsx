import * as React from "react";
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { giveDialog } from "../../lib/testing/give-dialog";
import { givePopover } from "../../lib/testing/give-popover";
import { Popover, PopoverContent } from "../popover/popover";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogTitle, type DialogContentProps } from "./dialog";

// What `DialogBody` does that needs no sizes, and what it asks of them, with the sizes made up. What only a browser can
// see is in screenshots/dialog-body.spec.ts.
const win = () => screen.getByRole<HTMLDialogElement>("dialog", { name: "Berth 14", hidden: true });
const body = () => document.querySelector<HTMLElement>("[data-8gn1-dialog-body]")!;
const button = (name: string) => screen.getByRole("button", { name, hidden: true });

/** jsdom knows no sizes. The body holds `content` in `room`, and the window is `left` higher than the body. */
let sizes = { content: 0, room: 0, left: 0 };
function measure(content: number, room: number, left = room) {
  sizes = { content, room, left };
}
const made = (name: string, of: (el: HTMLElement) => number) => vi.spyOn(HTMLElement.prototype, name as "offsetHeight", "get").mockImplementation(function (this: HTMLElement) {
  return of(this);
});

let take: (() => void)[] = [];
beforeEach(() => {
  take = [givePopover(), giveDialog()];
  measure(0, 0);
  const isBody = (el: HTMLElement) => el.hasAttribute("data-8gn1-dialog-body");
  made("scrollHeight", (el) => (isBody(el) ? sizes.content : el.tagName === "DIALOG" ? sizes.left : 0));
  made("offsetHeight", (el) => (isBody(el) ? sizes.room : 0));
  made("clientHeight", (el) => (isBody(el) ? sizes.room : el.tagName === "DIALOG" ? sizes.left : 0));
});
afterEach(() => {
  take.splice(0).forEach((back) => back());
  vi.restoreAllMocks();
});

function Page({ content, children, open = true }: { content?: DialogContentProps; children?: React.ReactNode; open?: boolean }) {
  return (
    <Dialog open={open}>
      <DialogContent aria-describedby={undefined} {...content}>
        <DialogTitle>Berth 14</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  );
}

describe("DialogBody", () => {
  it("has its name, the caller's ref, class and attributes, and the dialog's room at the sides", () => {
    const ref = React.createRef<HTMLDivElement>();
    render(<Page content={{ size: "lg" }}><DialogBody ref={ref} id="b" className="pe-16">x</DialogBody></Page>);
    expect(ref.current).toBe(body());
    expect(body()).toHaveAttribute("id", "b");
    expect(body()).toHaveClass("px-5", "pb-5", "before:h-5", "pe-16", "overflow-auto", "focus-ring-inside", "flex-auto", "min-h-0");
    expect(body()).not.toHaveClass("-mx-5");
  });

  it("reaches the edges of a small window, which has its room around everything", () => {
    render(<Page><DialogBody>x</DialogBody></Page>);
    expect(body()).toHaveClass("-mx-5", "px-5", "-my-1", "pb-1", "before:h-1");
    expect(body()).not.toHaveClass("pb-5");
  });

  it("makes the window a column while it is there, and leaves a window without one as it was", () => {
    const Some = ({ has }: { has: boolean }) => <Page>{has ? <DialogBody>x</DialogBody> : <p>x</p>}</Page>;
    const { rerender } = render(<Some has={false} />);
    expect(win()).not.toHaveClass("flex");
    rerender(<Some has />);
    expect(win()).toHaveClass("flex", "flex-col");
    rerender(<Some has={false} />);
    expect(win()).not.toHaveClass("flex");
  });

  it("is a stop only while it can scroll, and the caller's own tabIndex wins", () => {
    const { unmount } = render(<Page><DialogBody>x</DialogBody></Page>);
    expect(body()).not.toHaveAttribute("tabindex");
    unmount();
    measure(500, 200);
    const next = render(<Page><DialogBody>x</DialogBody></Page>);
    expect(body()).toHaveAttribute("tabindex", "0");
    expect(body()).toHaveClass("overscroll-contain");
    next.unmount();
    render(<Page><DialogBody tabIndex={-1}>x</DialogBody></Page>);
    expect(body()).toHaveAttribute("tabindex", "-1");
  });

  it("where too little room is left, it does not scroll: the large window does", () => {
    measure(500, 20);
    render(<Page content={{ size: "lg" }}><DialogBody>x</DialogBody></Page>);
    expect(body()).toHaveClass("shrink-0");
    expect(body()).not.toHaveClass("min-h-0");
    expect(body()).not.toHaveAttribute("tabindex");
    expect(win()).toHaveClass("overflow-y-auto", "overflow-x-hidden");
  });

  it("a large window with room for it does not scroll", () => {
    measure(500, 200);
    render(<Page content={{ size: "lg" }}><DialogBody>x</DialogBody></Page>);
    expect(win()).not.toHaveClass("overflow-y-auto");
  });

  it("a short one in a low window is not too little room", () => {
    measure(20, 20);
    render(<Page content={{ size: "lg" }}><DialogBody>x</DialogBody></Page>);
    expect(body()).toHaveClass("min-h-0");
  });

  it("is not where the focus starts, also when it is opened again while it closes", async () => {
    measure(500, 200);
    HTMLElement.prototype.getAnimations = () => [{ finished: new Promise(() => {}) } as unknown as Animation];
    const Two = ({ open }: { open: boolean }) => <Page open={open}><DialogBody>x</DialogBody><DialogFooter><button>Save</button></DialogFooter></Page>;
    const { rerender } = render(<Two open />);
    expect(button("Save")).toHaveFocus();
    rerender(<Two open={false} />);
    act(() => button("Save").blur());
    rerender(<Two open />);
    expect(button("Save")).toHaveFocus();
    expect(body()).toHaveAttribute("tabindex", "0");
    Reflect.deleteProperty(HTMLElement.prototype, "getAnimations");
  });

  it("stays a stop while it has the focus, and no longer once it has lost it", () => {
    measure(500, 200);
    const heard = vi.fn();
    const { rerender } = render(<Page><DialogBody onBlur={heard}><input aria-label="In" /></DialogBody></Page>);
    act(() => body().focus());
    measure(100, 200);
    act(() => screen.getByLabelText<HTMLInputElement>("In").focus());
    expect(body()).not.toHaveAttribute("tabindex");
    expect(heard).toHaveBeenCalled();
    rerender(<Page />);
  });

  it("marks what stands between it and its window, and takes the mark back with it", () => {
    const Some = ({ has, two = false }: { has: boolean; two?: boolean }) => (
      <Page>
        <form data-testid="form">
          <div data-testid="inner">{has && <DialogBody>x</DialogBody>}</div>
          {two && <DialogBody>y</DialogBody>}
        </form>
      </Page>
    );
    const { rerender } = render(<Some has two />);
    const marked = (id: string) => screen.getByTestId(id).hasAttribute("data-8gn1-dialog-through");
    expect([marked("form"), marked("inner"), win().hasAttribute("data-8gn1-dialog-through")]).toEqual([true, true, false]);
    rerender(<Some has={false} two />);
    expect([marked("form"), marked("inner")]).toEqual([true, false]);
    rerender(<Some has={false} />);
    expect(marked("form")).toBe(false);
  });

  it("in a panel in the window, it marks nothing: what is around it is the panel's", () => {
    render(
      <Page>
        <Popover open>
          <PopoverContent aria-label="More">
            <div data-testid="inner">
              <DialogBody>x</DialogBody>
            </div>
          </PopoverContent>
        </Popover>
      </Page>,
    );
    expect(document.querySelectorAll("[data-8gn1-dialog-through]")).toHaveLength(0);
  });
});
