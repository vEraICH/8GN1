import { render, screen } from "@testing-library/react";
import * as React from "react";
import { describe, expect, it } from "vitest";
import { Link } from "./link";

const link = () => screen.getByRole("link", { name: "Reports" });

describe("Link", () => {
  it("is an anchor that goes where it says", () => {
    render(<Link href="#reports">Reports</Link>);
    expect(link().tagName).toBe("A");
    expect(link()).toHaveAttribute("href", "#reports");
  });

  it("is in the brand colour's text shade, underlined, with the theme's focus ring", () => {
    render(<Link href="#reports">Reports</Link>);
    expect(link()).toHaveClass("text-accent-text", "underline", "focus-ring");
    expect(link()).not.toHaveClass("text-primary");
  });

  // What the classes do is asked in a browser (screenshots/table-rows.spec.ts): jsdom has no styles.
  it("is quiet in a table's cell by itself, and everywhere with quiet", () => {
    render(<Link href="#reports">Reports</Link>);
    expect(link()).toHaveClass("underline", "in-[[data-8gn1-table-cell],[data-8gn1-table-head]]:not-in-[:is([data-8gn1-table-cell],[data-8gn1-table-head])_[popover]]:not-[:hover,:focus]:not-forced-colors:no-underline");
    expect(link()).not.toHaveClass("not-[:hover,:focus]:not-forced-colors:no-underline");
  });

  it("is quiet where `quiet` says so, also on your own link, and writes no attribute for it", () => {
    render(
      <Link asChild quiet>
        <a href="#reports">Reports</a>
      </Link>,
    );
    expect(link()).toHaveClass("underline", "not-[:hover,:focus]:not-forced-colors:no-underline");
    expect(link()).not.toHaveAttribute("quiet");
  });

  it("has neither with quiet={false}, so that a cell leaves it underlined", () => {
    render(
      <Link href="#reports" quiet={false}>
        Reports
      </Link>,
    );
    expect(link()).toHaveClass("underline");
    expect(link().className).not.toContain("no-underline");
  });

  it("takes the size and weight of what it sits in", () => {
    render(<Link href="#reports">Reports</Link>);
    expect(link().className).not.toMatch(/\b(text-(caption|small|body|title|heading|xs|sm)|font-|role-|h-\d)/);
  });

  it("writes its name on its element, with no value", () => {
    render(<Link href="#reports">Reports</Link>);
    expect(link().getAttribute("data-8gn1-link")).toBe("");
  });

  it("puts its look on your own link with asChild, and keeps its ref and classes", () => {
    const ref = React.createRef<HTMLAnchorElement>();
    render(
      <Link asChild ref={ref}>
        <a href="#reports" className="mine">
          Reports
        </a>
      </Link>,
    );
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(link()).toHaveClass("mine", "text-accent-text", "underline");
    expect(link()).toHaveAttribute("data-8gn1-link", "");
    expect(ref.current).toBe(link());
  });
});
