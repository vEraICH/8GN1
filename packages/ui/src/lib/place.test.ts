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

describe("a panel that keeps clear of a phone's keyboard", () => {
  // As much of the window as is seen: 391 of 800, and the page has been slid by `top`.
  const keyboard = (top = 0, scale = 1) => vi.stubGlobal("visualViewport", { pageLeft: 0, pageTop: top, width: 1000, height: 391, scale });
  const clear = (side: Side = "bottom") => {
    end = keepPlaced(panel, control, { side, align: "start", gap: 4, clear: true });
    return [Number.parseFloat(panel.style.top), panel.dataset.side, panel.style.getPropertyValue("--room")];
  };

  it("stands under its control while there is room", () => {
    at.top = 100;
    keyboard();
    expect(clear()).toEqual([134, "bottom", "253px"]);
  });
  it("goes above it when the keyboard is in the way", () => {
    keyboard();
    expect(clear()).toEqual([146, "top", "292px"]);
  });
  it("counts from where the page has been slid to", () => {
    keyboard(250);
    expect(clear()).toEqual([334, "bottom", "303px"]);
  });
  it("goes back to the window when a person has zoomed in", () => {
    keyboard(0, 2);
    expect(clear()).toEqual([334, "bottom", "462px"]);
  });
  it("moves when the keyboard comes, and then stays on its side while there is room", () => {
    expect(clear()).toEqual([334, "bottom", "462px"]);
    keyboard();
    frame();
    expect(panel.dataset.side).toBe("top");
    vi.stubGlobal("visualViewport", undefined);
    frame();
    expect(panel.dataset.side).toBe("top");
  });
  it("goes below when there is no room on either hand", () => {
    Object.defineProperty(panel, "offsetWidth", { value: 700, configurable: true });
    expect(clear("left")[1]).toBe("bottom");
  });
  it("tells the panel how wide its control is", () => {
    clear();
    expect(panel.style.getPropertyValue("--beside")).toBe("100px");
  });
  it("leaves every other panel as it was", () => {
    keyboard();
    expect(put()).toEqual([400, 334, "bottom"]);
    expect(panel.style.getPropertyValue("--room")).toBe("");
  });
});

describe("a panel that is drawn away from where it was put", () => {
  // iOS 18 slides the page for its keyboard, and a fixed box goes along by as much.
  let slide = 0;
  let drawn = 1;
  let obeys = true;
  beforeEach(() => {
    slide = 0;
    drawn = 1;
    obeys = true;
    panel.getBoundingClientRect = () => {
      const [ox = 0, oy = 0] = panel.style.transformOrigin.split(" ").map((v, i) => (v.endsWith("%") ? (Number.parseFloat(v) / 100) * [200, 150][i]! : Number.parseFloat(v)));
      const left = obeys ? Number.parseFloat(panel.style.left) : 7;
      const top = obeys ? Number.parseFloat(panel.style.top) - slide : 7;
      return new DOMRect(left + ox * (1 - drawn), top + oy * (1 - drawn), 200 * drawn, 150 * drawn);
    };
  });
  const top = () => panel.getBoundingClientRect().top;

  it("comes back beside its control, in one frame, and goes on when the slide ends", () => {
    put();
    slide = 153;
    frame();
    expect(top()).toBe(334);
    at.top = 200;
    frame();
    expect(top()).toBe(234);
    slide = 0;
    frame();
    expect(top()).toBe(234);
  });
  it("is not misled by the opening movement, on any side", () => {
    drawn = 0.96;
    for (const side of ["bottom", "top", "left", "right"] as const) {
      const [left, y] = put(side);
      frame();
      frame();
      expect([Number.parseFloat(panel.style.left), Number.parseFloat(panel.style.top)]).toEqual([left, y]);
      end();
    }
  });
  it("leaves it alone when something else holds it", () => {
    obeys = false;
    put();
    for (let n = 0; n < 5; n++) frame();
    expect(panel.style.top).toBe("334px");
  });
});

describe("a panel that is larger than the window", () => {
  /** A panel that is as large as what is written on it says, and else 200 by 150, or `natural`. */
  const sized = (natural = { w: 200, h: 150 }) => {
    Object.defineProperty(panel, "offsetWidth", { get: () => Math.max(Number.parseFloat(panel.style.minWidth) || 0, Math.min(natural.w, Number.parseFloat(panel.style.maxWidth) || Infinity)), configurable: true });
    Object.defineProperty(panel, "offsetHeight", { get: () => Math.min(natural.h, Number.parseFloat(panel.style.maxHeight) || Infinity), configurable: true });
    return natural;
  };

  it("is given the width there is, and keeps its classes when it fits again", () => {
    const natural = sized({ w: 1200, h: 150 });
    put();
    expect(panel.style).toMatchObject({ minWidth: "1000px", maxWidth: "1000px", overflow: "auto", overscrollBehavior: "contain", left: "0px" });
    natural.w = 200;
    Object.defineProperty(document.documentElement, "clientWidth", { value: 1100, configurable: true });
    frame();
    expect([panel.style.minWidth, panel.style.maxWidth, panel.style.overflow, panel.style.overscrollBehavior]).toEqual(["", "", "", ""]);
  });

  it("gives back what the caller wrote on it", () => {
    const natural = sized({ w: 1200, h: 150 });
    panel.style.maxWidth = "1500px";
    put();
    natural.w = 200;
    Object.defineProperty(document.documentElement, "clientWidth", { value: 1600, configurable: true });
    frame();
    expect(panel.style.maxWidth).toBe("1500px");
  });

  it("keeps what the caller has written on it since, and a scroll bar of one side", () => {
    const natural = sized({ w: 200, h: 900 });
    panel.style.overflowY = "scroll";
    panel.style.maxHeight = "700px";
    put();
    expect([panel.style.maxHeight, panel.style.overflowY]).toEqual(["466px", "auto"]);
    panel.style.maxHeight = "100px";
    natural.h = 150;
    frame();
    expect([panel.style.maxHeight, panel.style.overflowY, panel.style.overflowX]).toEqual(["100px", "scroll", ""]);
  });

  it("breaks no words into letters in a panel that has a table, or that the caller lets scroll sideways", () => {
    Object.defineProperty(panel, "clientWidth", { value: 200, configurable: true });
    Object.defineProperty(panel, "scrollWidth", { value: 300, configurable: true });
    panel.style.overflow = "auto";
    put();
    expect(panel.style.overflowWrap).toBe("break-word");
    panel.style.overflow = "visible";
    panel.append(document.createElement("table"));
    at.left = 410;
    frame();
    expect(panel.style.overflowWrap).toBe("break-word");
  });

  it("breaks a word that is longer than the panel is wide, and only then", () => {
    let inside = 300;
    Object.defineProperty(panel, "clientWidth", { value: 200, configurable: true });
    Object.defineProperty(panel, "scrollWidth", { get: () => inside, configurable: true });
    panel.style.overflow = "visible"; // As our class says. The browser's own word for a popover is `auto`.
    put();
    expect(panel.style.overflowWrap).toBe("anywhere");
    // It does not fit anywhere for that: nothing else changes.
    expect([panel.style.maxWidth, panel.style.overflow]).toEqual(["", "visible"]);
    inside = 200;
    at.left = 410;
    frame();
    expect(panel.style.overflowWrap).toBe("");
  });

  it("is cut to the room on its side", () => {
    sized({ w: 200, h: 900 });
    expect(put()).toEqual([400, 334, "bottom"]);
    expect(panel.style.maxHeight).toBe("466px");
  });

  it("lies over its control where the room is less than a few lines, and stays in the window", () => {
    sized();
    vi.stubGlobal("innerHeight", 200);
    at.top = 70;
    expect(put()).toEqual([400, 72, "bottom"]);
    expect(panel.style.maxHeight).toBe("128px");
  });

  it("is never taller than the window", () => {
    sized();
    vi.stubGlobal("innerHeight", 100);
    at.top = 40;
    expect(put()).toEqual([400, 0, "top"]);
    expect(panel.style.maxHeight).toBe("100px");
  });

  it("goes out of the window with its control", () => {
    sized();
    at.top = -200;
    expect(put()).toEqual([400, -166, "bottom"]);
  });

  it("goes below its control when there is room on neither side of it", () => {
    sized({ w: 700, h: 150 });
    expect(put("right")).toEqual([300, 334, "bottom"]);
  });

  it("leaves the height to a panel for a phone's keyboard, which limits its own", () => {
    sized({ w: 200, h: 900 });
    end = keepPlaced(panel, control, { side: "bottom", align: "start", gap: 4, clear: true });
    expect(panel.style.maxHeight).toBe("");
  });

  it("shows the field that has the focus, when the window has become lower", () => {
    sized({ w: 200, h: 900 });
    panel.style.display = "block"; // jsdom hides every popover, and nothing hidden takes the focus.
    const field = panel.appendChild(document.createElement("input"));
    const show = vi.fn();
    field.scrollIntoView = show;
    Object.defineProperty(panel, "scrollHeight", { value: 900, configurable: true });
    Object.defineProperty(panel, "clientHeight", { get: () => panel.offsetHeight, configurable: true });
    put();
    field.focus();
    at.top = 310;
    frame();
    expect(show).not.toHaveBeenCalled();
    vi.stubGlobal("innerHeight", 500);
    frame();
    expect(show).toHaveBeenCalledWith({ block: "nearest" });
  });
});
