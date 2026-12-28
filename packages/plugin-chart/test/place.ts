import { afterAll, afterEach, beforeAll, beforeEach, expect, vi } from "vitest";

/** A test's page has no layout. This gives every element a size, and a drawn mark the place its own attributes say. */
export function giveSize(width = 600, height = 240) {
  beforeAll(() => {
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => width });
    Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get: () => height });
    SVGElement.prototype.getBoundingClientRect = function (this: SVGElement) {
      const read = (name: string) => Number(this.getAttribute(name) ?? 0);
      const r = read("r");
      return this.tagName === "circle" ? new DOMRect(read("cx") - r, read("cy") - r, 2 * r, 2 * r) : new DOMRect(read("x"), read("y"), read("width"), read("height"));
    };
  });
  afterAll(() => {
    // What the page had of its own is on the prototype above, and shows again.
    for (const name of ["clientWidth", "clientHeight"]) Reflect.deleteProperty(HTMLElement.prototype, name);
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
