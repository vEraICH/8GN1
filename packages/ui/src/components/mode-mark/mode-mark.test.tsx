import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ModeMark } from "./mode-mark";

describe("ModeMark", () => {
  it.each([[true, "Advanced", "1"], [false, "Simple", "0.4"]] as const)("advanced=%s: the word %s, and an icon that screen readers skip", (advanced, word, opacity) => {
    const { container } = render(<ModeMark advanced={advanced} />);
    expect(screen.getByText(word)).toBeInTheDocument();
    const svg = container.querySelector("svg")!;
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect([...svg.querySelectorAll("path[opacity]")].map((p) => p.getAttribute("opacity"))).toEqual([opacity, opacity]);
  });
});
