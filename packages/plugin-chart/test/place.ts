import { afterAll, afterEach, beforeAll, beforeEach, expect, vi } from "vitest";

/** How large the tooltip is. */
export const TIP = { width: 120, height: 60 };

/** A test's page has no layout. This gives every element a size, and a drawn mark the place its own attributes say. */
export function giveSize(width = 600, height = 240) {
  const before = Object.fromEntries(["offsetWidth", "offsetHeight"].map((name) => [name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)!]));
  beforeAll(() => {
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => width });
    Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get: () => height });
    // The tooltip is the only thing that asks how large it is itself.
    Object.defineProperty(HTMLElement.prototype, "offsetWidth", { configurable: true, get: () => TIP.width });
    Object.defineProperty(HTMLElement.prototype, "offsetHeight", { configurable: true, get: () => TIP.height });
    SVGElement.prototype.getBoundingClientRect = function (this: SVGElement) {
      const read = (name: string) => Number(this.getAttribute(name) ?? 0);
      const r = read("r");
      return this.tagName === "circle" ? new DOMRect(read("cx") - r, read("cy") - r, 2 * r, 2 * r) : new DOMRect(read("x"), read("y"), read("width"), read("height"));
    };
  });
  afterAll(() => {
    // What the page had of its own is on the prototype above, and shows again.
    for (const name of ["clientWidth", "clientHeight"]) Reflect.deleteProperty(HTMLElement.prototype, name);
    for (const [name, own] of Object.entries(before)) Object.defineProperty(HTMLElement.prototype, name, own);
    Reflect.deleteProperty(SVGElement.prototype, "getBoundingClientRect");
  });
}

/** React and the engine say what is wrong on the console. A test here fails when they say anything. */
export function staySilent() {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    const said = [...vi.mocked(console.error).mock.calls, ...vi.mocked(console.warn).mock.calls];
    vi.restoreAllMocks();
    expect(said).toEqual([]);
  });
}
