import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Align, keepPlaced, type Side } from "./place";

// A window of 1000 by 800, a control of 100 by 30 and a panel of 200 by 150.
let control: HTMLElement;
let panel: HTMLElement;
let at = { left: 400, top: 300 };
let frames: FrameRequestCallback[] = [];
const frame = () => frames.splice(0).forEach((look) => look(0));
let end = () => {};
const put = (side: Side = "bottom", align: Align = "start", gap = 4) => {
  end = keepPlaced(panel, control, { side, align, gap });
  return [Number.parseFloat(panel.style.left), Number.parseFloat(panel.style.top), panel.dataset.side];
};

beforeEach(() => {
  control = document.body.appendChild(document.createElement("button"));
  panel = document.body.appendChild(document.createElement("div"));
  panel.setAttribute("popover", "auto");
  at = { left: 400, top: 300 };
  control.getBoundingClientRect = () => new DOMRect(at.left, at.top, 100, 30);
  Object.defineProperty(panel, "offsetWidth", { value: 200, configurable: true });
  Object.defineProperty(panel, "offsetHeight", { value: 150, configurable: true });
  Object.defineProperty(document.documentElement, "clientWidth", { value: 1000, configurable: true });
  vi.stubGlobal("innerHeight", 800);
  frames = [];
  vi.stubGlobal("requestAnimationFrame", (look: FrameRequestCallback) => frames.push(look));
  vi.stubGlobal("cancelAnimationFrame", () => (frames = []));
});
afterEach(() => {
  end();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
  document.body.removeAttribute("style");
  delete (document.documentElement as unknown as { clientWidth?: number }).clientWidth;
});

describe("a panel beside its control", () => {
  it.each([
    ["bottom", "start", 400, 334],
    ["bottom", "center", 350, 334],
    ["bottom", "end", 300, 334],
    ["top", "start", 400, 146],
    ["right", "start", 504, 300],
    ["right", "center", 504, 240],
    ["right", "end", 504, 180],
    ["left", "start", 196, 300],
  ] as const)("%s, %s", (side, align, left, top) => expect(put(side, align)).toEqual([left, top, side]));

  it("takes the other side when this one is too small", () => {
    at.top = 700;
    expect(put("bottom")).toEqual([400, 546, "top"]);
    end();
    at = { left: 20, top: 300 };
    expect(put("left")).toEqual([124, 300, "right"]);
  });

  it("keeps its side when the other is smaller still", () => {
    vi.stubGlobal("innerHeight", 160);
    at.top = 40;
    expect(put("bottom")[2]).toBe("bottom");
  });

  it("slides along the edge to stay on the screen", () => {
    at.left = 950;
    expect(put("bottom", "start")[0]).toBe(800);
    end();
    at.left = 10;
    expect(put("bottom", "end")[0]).toBe(0);
  });

  it("starts at the right end where text runs from right to left", () => {
    document.body.style.direction = "rtl";
    panel.style.direction = "rtl";
    expect(put("bottom", "start")[0]).toBe(300);
    end();
    expect(put("bottom", "end")[0]).toBe(400);
  });

  it("grows out of its control", () => {
    put("bottom", "start");
    expect(panel.style.transformOrigin).toBe("50px 0%");
    end();
    put("left", "start");
    expect(panel.style.transformOrigin).toBe("100% 15px");
  });

  it("follows when the control moves for any reason, and stops when told", () => {
    put();
    at.top = 324; // a line of text arrived above
    frame();
    expect(panel.style.top).toBe("358px");
    end();
    at.top = 100;
    frame();
    expect(panel.style.top).toBe("358px");
  });

  it("follows when the panel or the window changes size", () => {
    put("bottom", "end");
    Object.defineProperty(panel, "offsetWidth", { value: 240, configurable: true });
    frame();
    expect(panel.style.left).toBe("260px");
    vi.stubGlobal("innerHeight", 400);
    frame();
    expect(panel.dataset.side).toBe("top");
  });

  it("lies in the page, without the popover feature, when something around it shifts it", () => {
    panel.removeAttribute("popover");
    let shift = 0;
    panel.getBoundingClientRect = () => new DOMRect(Number.parseFloat(panel.style.left) + shift, Number.parseFloat(panel.style.top), 200, 150);
    expect(put()).toEqual([400, 334, "bottom"]);
    expect(panel.style.position).toBe("");
    end();
    shift = 70;
    put();
    expect(panel.style.position).toBe("static");
  });

  it("writes nothing while nothing moves", () => {
    put();
    panel.style.top = "1px";
    frame();
    frame();
    expect(panel.style.top).toBe("1px");
  });
});
