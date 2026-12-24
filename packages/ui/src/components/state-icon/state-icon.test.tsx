import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StateIcon } from "./state-icon";

describe("StateIcon (category-based)", () => {
  it("is an accessible image named after the lane label", () => {
    render(<StateIcon category="started" label="In progress" />);
    expect(screen.getByRole("img", { name: "In progress" })).toBeInTheDocument();
  });

  it("falls back to a category hue when no colour is given (started → warn, completed → ok)", () => {
    render(<StateIcon category="started" data-testid="r" />);
    expect(screen.getByTestId("r").getAttribute("class")).toContain("text-warn");
    render(<StateIcon category="completed" data-testid="d" />);
    expect(screen.getByTestId("d").getAttribute("class")).toContain("text-ok");
    expect(screen.getByTestId("r").getAttribute("class")).not.toContain("primary");
  });

  it("uses the lane colour inline when provided, dropping the fallback hue class", () => {
    render(<StateIcon category="started" color="#7c5ce0" data-testid="c" />);
    const el = screen.getByTestId("c");
    expect(el.getAttribute("style")).toMatch(/color/); // inline colour set (React normalises the hex)
    expect(el.getAttribute("class")).not.toContain("text-warn"); // fallback hue dropped
  });

  it("draws the progress pie from the progress prop", () => {
    render(<StateIcon category="started" progress={0.5} data-testid="p" />);
    const pie = screen.getByTestId("p").querySelector("circle[stroke-dasharray][transform]");
    expect(pie?.getAttribute("stroke-dasharray")).toMatch(/^7\.54 /); // 0.5 × 2π×2.4
  });
});
