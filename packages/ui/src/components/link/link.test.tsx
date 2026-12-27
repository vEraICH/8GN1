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
