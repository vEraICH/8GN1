import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Density } from "./density";

describe("Density", () => {
  it("marks the region and takes no box of its own", () => {
    const { container } = render(
      <Density value="compact">
        <p>inside</p>
      </Density>,
    );
    const el = container.firstChild as HTMLElement;
    expect(el.getAttribute("data-density")).toBe("compact");
    expect(el.className).toBe("contents");
    expect(el.textContent).toBe("inside");
  });

  it("with asChild, marks the child and adds no wrapper", () => {
    const { container } = render(
      <Density value="comfortable" asChild>
        <section className="grid">inside</section>
      </Density>,
    );
    expect(container.children).toHaveLength(1);
    const el = container.firstChild as HTMLElement;
    expect(el.tagName).toBe("SECTION");
    expect(el.getAttribute("data-density")).toBe("comfortable");
    expect(el.className).toBe("grid");
  });

  it("has its name on its element, with no value, with and without a wrapper", () => {
    for (const asChild of [false, true]) {
      const { container, unmount } = render(
        <Density value="compact" asChild={asChild}>
          <p>inside</p>
        </Density>,
      );
      expect(container.firstElementChild?.getAttribute("data-8gn1-density")).toBe("");
      unmount();
    }
  });

  it("nests: the inner region carries its own value", () => {
    const { container } = render(
      <Density value="comfortable">
        <Density value="compact">
          <p>inside</p>
        </Density>
      </Density>,
    );
    const marks = [...container.querySelectorAll("[data-density]")].map((el) => el.getAttribute("data-density"));
    expect(marks).toEqual(["comfortable", "compact"]);
  });
});
