import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fitText } from "./chart-text";

/** Every letter is one wide. */
const letters = (text: string) => text.length;

describe("fitText", () => {
  it("leaves a name that fits as it is", () => {
    expect(fitText("North Quay", 10, 1, letters)).toEqual(["North Quay"]);
  });

  it("breaks between words, on as many lines as it may use", () => {
    expect(fitText("Container Terminal East", 10, 3, letters)).toEqual(["Container", "Terminal", "East"]);
  });

  it("keeps the last word when it cuts a name, for that is what tells two places apart", () => {
    expect(fitText("Container Terminal East", 15, 1, letters)).toEqual(["Container…East"]);
    expect(fitText("Container Terminal West", 15, 1, letters)).toEqual(["Container…West"]);
  });

  it("cuts one long word at its end", () => {
    expect(fitText("Breakwater", 6, 2, letters)).toEqual(["Break…"]);
  });

  it("breaks Thai, which has no spaces, between its words, and never inside a letter with its marks", () => {
    const lines = fitText("ท่าเรือแหลมฉบัง", 9, 2, letters);
    expect(lines).toHaveLength(2);
    expect(lines.join("")).toBe("ท่าเรือแหลมฉบัง");
    expect(fitText("ที่", 1, 1, letters)).toEqual(["…"]);
  });

  it("ends, however little room there is", () => {
    expect(fitText("Quay", 0, 3, letters)).toEqual(["…"]);
    expect(fitText("", 0, 3, letters)).toEqual([""]);
  });
});

describe("useBox", () => {
  // A page with letters: each sign is 10 wide at first, while its place is shown, and a canvas says 7 for each letter it is asked for.
  let shown = 0;
  let sign = 10;
  let watched: (() => void)[];
  const asked: string[] = [];
  const own = Object.fromEntries((["clientWidth", "offsetWidth"] as const).map((name) => [name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)]));
  const show = (width: number) => act(() => ((shown = width), watched.forEach((tell) => tell())));

  beforeEach(() => {
    [shown, sign, watched, asked.length] = [0, 10, [], 0];
    vi.stubGlobal("ResizeObserver", class { constructor(private tell: () => void) {} observe() { watched.push(this.tell); } disconnect() {} });
    vi.stubGlobal("CanvasRenderingContext2D", class {});
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ measureText: (text: string) => (asked.push(text), { width: text.length * 7 }) } as never);
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => shown });
    Object.defineProperty(HTMLElement.prototype, "offsetWidth", { configurable: true, get(this: HTMLElement) { return shown && this.textContent!.length * sign; } });
    vi.resetModules();
  });

  afterEach(() => {
    for (const [name, one] of Object.entries(own)) one ? Object.defineProperty(HTMLElement.prototype, name, one) : Reflect.deleteProperty(HTMLElement.prototype, name);
    Reflect.deleteProperty(document, "fonts");
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function start() {
    const { useBox } = await import("./chart-text");
    const place = { current: document.body.appendChild(document.createElement("div")) };
    return renderHook(() => useBox(place, true)).result;
  }

  it("reads nothing in a place that is not shown, and measures the letters when it is", async () => {
    const result = await start();
    expect(result.current).toBeNull();
    show(600);
    expect(result.current!.width).toBe(600);
    expect(result.current!.measure("-1,111")).toBeGreaterThanOrEqual(60);
    // Hidden again it stays as it was, so that nothing is drawn anew when it comes back.
    const before = result.current;
    show(0);
    show(600);
    expect(result.current).toBe(before);
  });

  it("measures again when the page's letters came while it was hidden", async () => {
    let come = () => {};
    const fonts = { status: "loading", ready: new Promise<void>((done) => (come = done)) };
    Object.defineProperty(document, "fonts", { configurable: true, value: fonts });
    const result = await start();
    show(600);
    expect(result.current!.measure("1,111")).toBeLessThan(60);
    show(0);
    [fonts.status, sign] = ["loaded", 20];
    await act(async () => come());
    show(600);
    expect(result.current!.measure("1,111")).toBeGreaterThanOrEqual(100);
  });

  it("measures letters that join as they stand, each run by itself, and what is between them on the page", async () => {
    const result = await start();
    show(600);
    expect(result.current!.measure("ميناء جدة-12")).toBeCloseTo(8 * 7 + 4 * 10, -1);
    expect(asked).toEqual(["ميناء", "جدة"]);
  });

  it("counts the letter spacing for Latin words, and none for a text that is drawn without it", async () => {
    const { useBox } = await import("./chart-text");
    const place = { current: document.body.appendChild(document.createElement("div")) };
    place.current.style.letterSpacing = "1px";
    const result = renderHook(() => useBox(place, true)).result;
    show(600);
    // A sign is 10 wide on the page, its spacing with it. Half a pixel is spared.
    expect(result.current!.measure("ab")).toBeCloseTo(2 * 10 + 0.5, 0);
    expect(result.current!.measure("ميناء a")).toBeCloseTo(5 * 7 + 2 * 9 + 0.5, 0);
  });
});
