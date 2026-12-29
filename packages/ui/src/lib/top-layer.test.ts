import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { givePopover } from "./testing/give-popover";
import { whenShown } from "./top-layer";

givePopover();

const refusal = () => new DOMException("another popover is being hidden", "InvalidStateError");
function panel(refusals: number) {
  const el = document.body.appendChild(document.createElement("div"));
  const show = vi.fn(() => {
    if (show.mock.calls.length <= refusals) throw refusal();
  });
  el.showPopover = show;
  return { el, show };
}

describe("whenShown", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    document.body.textContent = "";
  });

  it("shows at once when the browser does not refuse", () => {
    const { el, show } = panel(0);
    const undo = vi.fn();
    const then = vi.fn(() => undo);
    const back = whenShown(el, then);
    expect([show.mock.calls.length, then.mock.calls.length]).toEqual([1, 1]);
    back();
    expect(undo).toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("asks once more when it is refused, and only then goes on", () => {
    const { el, show } = panel(1);
    const undo = vi.fn();
    const then = vi.fn(() => undo);
    const back = whenShown(el, then);
    expect(then).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect([show.mock.calls.length, then.mock.calls.length]).toEqual([2, 1]);
    back();
    expect(undo).toHaveBeenCalled();
  });

  it("does not show what was taken back before its turn", () => {
    const { el, show } = panel(1);
    const then = vi.fn();
    whenShown(el, then)();
    vi.runAllTimers();
    expect(show).toHaveBeenCalledTimes(1);
    expect(then).not.toHaveBeenCalled();
  });

  it("does not show what left the page, or whose button did", () => {
    const gone = panel(1);
    whenShown(gone.el);
    gone.el.remove();
    const lone = panel(1);
    const button = document.body.appendChild(document.createElement("button"));
    const refused = vi.fn();
    whenShown(lone.el, undefined, { button, refused });
    button.remove();
    vi.runAllTimers();
    expect([gone.show.mock.calls.length, lone.show.mock.calls.length]).toEqual([1, 1]);
    expect(refused).toHaveBeenCalledTimes(1);
  });

  it("says so when it is refused twice, and does not keep it to itself", () => {
    const { el } = panel(2);
    const refused = vi.fn();
    whenShown(el, undefined, { refused });
    expect(() => vi.runAllTimers()).toThrow("another popover");
    expect(refused).toHaveBeenCalledTimes(1);
  });

  it("does not hide any other fault", () => {
    const { el } = panel(0);
    el.showPopover = () => {
      throw new DOMException("no", "NotSupportedError");
    };
    expect(() => whenShown(el)).toThrow("no");
    el.remove();
    el.showPopover = () => {
      throw refusal();
    };
    expect(() => whenShown(el)).toThrow("another popover");
  });
});
