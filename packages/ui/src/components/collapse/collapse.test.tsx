import { act, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Collapse } from "./collapse";

/**
 * The shared collapse.
 *
 * The visible part is a `grid-template-rows` transition and there is no layout in jsdom to assert
 * it against, so what this pins down is everything around it — which is where the bugs are:
 *
 *  • children must UNMOUNT once closed. Every collapse in the product used to unmount outright, and
 *    a primitive that keeps them forever would quietly turn "collapse a group you don't care about"
 *    from a way to shed DOM into a way to accumulate it.
 *  • ...but not until the exit has played, or there is nothing left to animate.
 *  • closed content must be out of the a11y tree and the tab order while it is still mounted,
 *    otherwise the exit window is a window where screen readers and Tab see phantom rows.
 *  • an open collapse must render its children immediately, with no transition tick first — the
 *    first paint of a list is not an animation.
 */

function open(children = <button>row</button>) {
  return render(<Collapse open>{children}</Collapse>);
}

describe("Collapse", () => {
  it("has its name on its element, with no value", () => {
    const { container } = open();
    expect(container.firstElementChild?.getAttribute("data-8gn1-collapse")).toBe("");
  });

  it("renders its children when open", () => {
    open();
    expect(screen.getByRole("button", { name: "row" })).toBeInTheDocument();
  });

  it("renders nothing when it starts closed — a collapsed group costs no DOM", () => {
    render(
      <Collapse open={false}>
        <button>row</button>
      </Collapse>,
    );
    expect(screen.queryByRole("button", { name: "row" })).not.toBeInTheDocument();
  });

  // Queried through the DOM rather than by role on purpose: `getByRole` will not see the closing
  // content, because it is aria-hidden. That is the point — mounted, and out of the a11y tree.
  it("keeps children in the DOM but out of the a11y tree while the exit plays", () => {
    const { rerender, container } = open();
    rerender(
      <Collapse open={false}>
        <button>row</button>
      </Collapse>,
    );
    expect(container.querySelector("button")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "row" })).not.toBeInTheDocument();
  });

  it("drops them once the exit ends", () => {
    const { rerender, container } = open();
    rerender(
      <Collapse open={false}>
        <button>row</button>
      </Collapse>,
    );
    act(() => {
      (container.firstElementChild as HTMLElement).dispatchEvent(
        new Event("transitionend", { bubbles: true }),
      );
    });
    expect(screen.queryByRole("button", { name: "row" })).not.toBeInTheDocument();
  });

  it("hides the closing content from assistive tech and the tab order meanwhile", () => {
    const { rerender, container } = open();
    rerender(
      <Collapse open={false}>
        <button>row</button>
      </Collapse>,
    );
    const region = container.firstElementChild as HTMLElement;
    expect(region).toHaveAttribute("aria-hidden", "true");
    expect(region.hasAttribute("inert")).toBe(true);
  });

  it("writes inert into server-rendered HTML for closed content, and not for open", () => {
    expect(renderToString(<Collapse open={false}>row</Collapse>)).toContain('inert=""');
    expect(renderToString(<Collapse open>row</Collapse>)).not.toContain("inert");
  });

  it("is neither hidden nor inert while open", () => {
    const { container } = open();
    const region = container.firstElementChild as HTMLElement;
    expect(region).not.toHaveAttribute("aria-hidden");
    expect(region.hasAttribute("inert")).toBe(false);
  });

  it("re-opening mid-exit keeps the children and cancels the unmount", () => {
    const { rerender, container } = open();
    rerender(
      <Collapse open={false}>
        <button>row</button>
      </Collapse>,
    );
    rerender(
      <Collapse open>
        <button>row</button>
      </Collapse>,
    );
    // The stale transitionend from the cancelled exit must not take the children with it.
    act(() => {
      (container.firstElementChild as HTMLElement).dispatchEvent(
        new Event("transitionend", { bubbles: true }),
      );
    });
    expect(screen.getByRole("button", { name: "row" })).toBeInTheDocument();
  });

  it("ignores a transition ending inside the content — transitionend bubbles", () => {
    const { rerender, container } = render(
      <Collapse open>
        <button className="transition-colors">row</button>
      </Collapse>,
    );
    rerender(
      <Collapse open={false}>
        <button className="transition-colors">row</button>
      </Collapse>,
    );
    act(() => {
      // A row's own hover transition finishing is not this collapse finishing.
      container.querySelector("button")!.dispatchEvent(new Event("transitionend", { bubbles: true }));
    });
    expect(container.querySelector("button")).toBeInTheDocument();
  });

  it("animates on the movement token, not a hand-typed duration", () => {
    const { container } = open();
    const region = container.firstElementChild as HTMLElement;
    expect(region.className).toContain("duration-[var(--duration-move)]");
    expect(region.className).toContain("ease-in-out");
  });

  it("animates grid-template-rows and clips — never height, never `all`", () => {
    const { container } = open();
    const region = container.firstElementChild as HTMLElement;
    expect(region.className).toContain("transition-[grid-template-rows]");
    expect(region.className).not.toContain("transition-all");
    expect(region.firstElementChild).toHaveClass("overflow-hidden");
  });

  it("passes a className through so callers can lay it out", () => {
    const { container } = render(
      <Collapse open className="mt-2">
        <button>row</button>
      </Collapse>,
    );
    expect(container.firstElementChild).toHaveClass("mt-2");
  });
});
