import { fireEvent, render } from "@testing-library/react";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { Slot } from "./slot";

describe("Slot", () => {
  it("puts its props on the child and adds no element", () => {
    const { container } = render(
      <Slot data-x="1" aria-label="Open">
        <a href="/x">Open</a>
      </Slot>,
    );
    expect(container.children).toHaveLength(1);
    const el = container.firstChild as HTMLElement;
    expect(el.tagName).toBe("A");
    expect(el.getAttribute("data-x")).toBe("1");
    expect(el.getAttribute("aria-label")).toBe("Open");
    expect(el.getAttribute("href")).toBe("/x");
  });

  it("joins class names, the slot's first", () => {
    const { container } = render(
      <Slot className="a b">
        <span className="c" />
      </Slot>,
    );
    expect((container.firstChild as HTMLElement).className).toBe("a b c");
  });

  it("merges styles, and the child's own value wins", () => {
    const { container } = render(
      <Slot style={{ color: "red", margin: 1 }}>
        <span style={{ color: "blue" }} />
      </Slot>,
    );
    const el = container.firstChild as HTMLElement;
    expect(el.style.color).toBe("blue");
    expect(el.style.margin).toBe("1px");
  });

  it("lets the child's own attribute win", () => {
    const { container } = render(
      <Slot id="slot" title="slot">
        <span id="child" />
      </Slot>,
    );
    const el = container.firstChild as HTMLElement;
    expect(el.id).toBe("child");
    expect(el.title).toBe("slot");
  });

  it("calls both handlers, the child's first", () => {
    const order: string[] = [];
    const { container } = render(
      <Slot onClick={() => order.push("slot")}>
        <button onClick={() => order.push("child")} />
      </Slot>,
    );
    fireEvent.click(container.firstChild as HTMLElement);
    expect(order).toEqual(["child", "slot"]);
  });

  it("calls the slot's handler when the child has none", () => {
    const onClick = vi.fn();
    const { container } = render(
      <Slot onClick={onClick}>
        <button />
      </Slot>,
    );
    fireEvent.click(container.firstChild as HTMLElement);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("sets both refs", () => {
    const outer = React.createRef<HTMLElement>();
    const inner = React.createRef<HTMLButtonElement>();
    render(
      <Slot ref={outer}>
        <button ref={inner} />
      </Slot>,
    );
    expect(outer.current).toBeInstanceOf(HTMLButtonElement);
    expect(inner.current).toBe(outer.current);
  });

  it("draws nothing for no child, and refuses more than one", () => {
    expect(render(<Slot />).container.firstChild).toBeNull();
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(
        <Slot>
          <span />
          <span />
        </Slot>,
      ),
    ).toThrow("exactly one child");
    quiet.mockRestore();
  });
});
