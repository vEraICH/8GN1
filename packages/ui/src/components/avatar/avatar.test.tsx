import { act, render, screen } from "@testing-library/react";
import * as React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Avatar } from "./avatar";

/* jsdom loads no pictures. This one loads when a test says so, or at once when the browser "has" it already. */
let asked: FakeImage[] = [];
let stored: string[] = [];
let broken: string[] = [];
class FakeImage extends EventTarget {
  complete = false;
  naturalWidth = 0;
  #src = "";
  constructor() {
    super();
    asked.push(this);
  }
  get src() {
    return this.#src;
  }
  set src(value: string) {
    this.#src = value;
    if (stored.includes(value)) this.naturalWidth = 40;
    this.complete = stored.includes(value) || broken.includes(value);
  }
}
const say = (src: string, what: "load" | "error") => act(() => asked.filter((image) => image.src === src).forEach((image) => image.dispatchEvent(new Event(what))));
const picture = (container: HTMLElement) => container.querySelector("img");

beforeEach(() => {
  asked = [];
  stored = [];
  broken = [];
  vi.stubGlobal("Image", FakeImage);
});
afterEach(() => vi.unstubAllGlobals());

describe("Avatar's picture", () => {
  it("shows the letters until the picture has loaded, and then the picture alone", () => {
    const { container } = render(<Avatar src="/a.png" alt="Robin Stone" fallback="RS" />);
    expect(picture(container)).toBeNull();
    expect(screen.getByText("RS")).toBeInTheDocument();
    say("/a.png", "load");
    expect(picture(container)).toHaveAttribute("src", "/a.png");
    // A picture that is not square is cut to the disc and not squeezed into it.
    expect(picture(container)).toHaveClass("size-full", "object-cover");
    expect(screen.queryByText("RS")).toBeNull();
  });

  it("keeps the letters when the picture fails, also one the browser knows to be broken", () => {
    broken = ["/known.png"];
    const { container } = render(
      <>
        <Avatar src="/a.png" fallback="RS" />
        <Avatar src="/known.png" fallback="NS" />
      </>,
    );
    say("/a.png", "error");
    expect(picture(container)).toBeNull();
    expect(screen.getByText("RS")).toBeInTheDocument();
    expect(screen.getByText("NS")).toBeInTheDocument();
  });

  it("shows the letters again for a new `src`, never the old picture, and a late answer for the old one changes nothing", () => {
    const { container, rerender } = render(<Avatar src="/a.png" fallback="RS" />);
    say("/a.png", "load");
    rerender(<Avatar src="/b.png" fallback="NS" />);
    expect(picture(container)).toBeNull();
    expect(screen.getByText("NS")).toBeInTheDocument();
    say("/a.png", "load");
    expect(picture(container)).toBeNull();
    say("/b.png", "load");
    expect(picture(container)).toHaveAttribute("src", "/b.png");
    say("/a.png", "load");
    expect(picture(container)).toHaveAttribute("src", "/b.png");
    rerender(<Avatar fallback="NS" />);
    expect(picture(container)).toBeNull();
    expect(screen.getByText("NS")).toBeInTheDocument();
  });

  it("draws a picture the browser already has before the first paint, with no frame of letters", async () => {
    stored = ["/a.png"];
    // Without `act`, which would wait for more than the browser does. The observer is called at the end of the
    // task that changed the page, and so before the browser paints.
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", false);
    const host = document.createElement("div");
    const first = new Promise<boolean>((resolve) => new MutationObserver(() => resolve(!!picture(host))).observe(host, { childList: true, subtree: true }));
    const root = createRoot(host);
    root.render(<Avatar src="/a.png" fallback="RS" />);
    expect(await first).toBe(true);
    root.unmount();
  });

  it("is drawn by the server with its letters, and hydrates without a word from React", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    stored = ["/a.png"];
    const element = <Avatar src="/a.png" alt="Robin Stone" fallback="RS" />;
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = renderToString(element);
    expect(host).toHaveTextContent("RS");
    expect(picture(host)).toBeNull();
    const recoverable = vi.fn();
    // This test's "server" has a DOM, so React 18 warns there about the layout effect. avatar.server.test.tsx has none.
    errors.mockClear();
    const root = await act(async () => hydrateRoot(host, element, { onRecoverableError: recoverable }));
    expect(recoverable).not.toHaveBeenCalled();
    expect(errors.mock.calls).toEqual([]);
    expect(picture(host)).toHaveAttribute("src", "/a.png");
    await act(async () => root.unmount());
    host.remove();
    errors.mockRestore();
  });
});

describe("Avatar's name", () => {
  it("is `alt` for the letters while they stand, and for the picture after: one name, the same one", () => {
    render(<Avatar src="/a.png" alt="Robin Stone" fallback="RS" />);
    expect(screen.getByRole("img", { name: "Robin Stone" })).toHaveTextContent("RS");
    say("/a.png", "load");
    expect(screen.getAllByRole("img", { name: "Robin Stone" })).toHaveLength(1);
  });

  it("is `aria-label` on the whole, as one picture", () => {
    const { rerender } = render(<Avatar fallback="RS" aria-label="Robin Stone" />);
    const all = screen.getByRole("img", { name: "Robin Stone" });
    expect(all).toHaveAttribute("data-8gn1-avatar");
    expect(screen.getByText("RS")).toHaveAttribute("aria-hidden", "true");
    rerender(<Avatar src="/a.png" alt="Robin" fallback="RS" aria-label="Robin Stone" />);
    expect(screen.getAllByRole("img")).toEqual([all]);
    expect(screen.getByText("RS")).toHaveAttribute("aria-hidden", "true");
    say("/a.png", "load");
    expect(screen.getAllByRole("img")).toEqual([all]);
  });

  it("is the words that aria-labelledby points at, as one picture", () => {
    render(
      <>
        <p id="who">Robin Stone</p>
        <Avatar fallback="RS" aria-labelledby="who" />
      </>,
    );
    expect(screen.getByRole("img", { name: "Robin Stone" })).toHaveAttribute("data-8gn1-avatar");
    expect(screen.getByText("RS")).toHaveAttribute("aria-hidden", "true");
  });

  it("is nothing with an empty `alt`: the letters are not read in place of a picture that says nothing", () => {
    render(<Avatar src="/a.png" alt="" fallback="RS" />);
    expect(screen.getByText("RS")).toHaveAttribute("aria-hidden", "true");
  });

  it("is only the letters without `alt`, and there is no picture role without a name", () => {
    const { container } = render(
      <>
        <Avatar fallback="RS" />
        <Avatar src="/a.png" fallback="NS" />
      </>,
    );
    expect(container.querySelector("[role]")).toBeNull();
    say("/a.png", "load");
    expect(picture(container)).toHaveAttribute("alt", "NS");
  });

  it("is hidden whole with aria-hidden", () => {
    render(<Avatar src="/a.png" alt="Robin Stone" fallback="RS" aria-hidden />);
    expect(screen.queryByRole("img")).toBeNull();
  });
});

describe("Avatar follows the foundations", () => {
  const drawn = (element: React.ReactElement) => render(element).container.firstElementChild!;

  it("takes each size from steps, with its letters, and medium by itself", () => {
    expect(drawn(<Avatar fallback="RS" size="sm" />)).toHaveClass("size-4", "letters-sm");
    expect(drawn(<Avatar fallback="RS" />)).toHaveClass("size-5", "letters-md");
    expect(drawn(<Avatar fallback="RS" size="lg" />)).toHaveClass("size-7", "letters-lg");
  });

  it("writes no number of its own", () => {
    for (const kind of ["human", "agent"] as const) expect(drawn(<Avatar fallback="RS" kind={kind} />).className).not.toMatch(/\[|text-(xs|sm)\b/);
  });

  it("draws a person round and an agent square, in the review colour and never squeezed", () => {
    expect(drawn(<Avatar fallback="RS" />)).toHaveClass("rounded-full", "role-strong");
    const agent = drawn(<Avatar fallback="AI" kind="agent" />);
    expect(agent).toHaveClass("corner-sm", "border-review", "text-review", "flex-none");
    expect(agent).not.toHaveClass("rounded-full");
  });

  it("writes its name on its element, with no value, and takes a ref and other attributes there", () => {
    const ref = React.createRef<HTMLSpanElement>();
    const el = drawn(<Avatar ref={ref} fallback="RS" id="a" className="shrink-0" />);
    expect(el).toHaveAttribute("data-8gn1-avatar", "");
    expect(el).toHaveAttribute("id", "a");
    expect(el).toHaveClass("shrink-0");
    expect(ref.current).toBe(el);
  });
});
