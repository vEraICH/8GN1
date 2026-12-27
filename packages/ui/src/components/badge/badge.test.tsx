import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Badge } from "./badge";

describe("Badge", () => {
  it("is neutral by default, and says so on its element", () => {
    render(<Badge>Draft</Badge>);
    const badge = screen.getByText("Draft").parentElement!;
    expect(badge).toHaveClass("bg-neutral-bg", "text-neutral-text");
    expect(badge).toHaveAttribute("data-8gn1-badge", "tone=neutral");
  });

  it("wears each tone's fill and its text shade, never the mark's colour", () => {
    for (const tone of ["success", "warning", "danger", "accent"] as const) {
      const { unmount } = render(<Badge tone={tone}>Word</Badge>);
      const badge = screen.getByText("Word").parentElement!;
      expect(badge).toHaveClass(`bg-${tone}-bg`, `text-${tone}-text`);
      expect(badge).not.toHaveClass(`text-${tone}`);
      expect(badge).toHaveAttribute("data-8gn1-badge", `tone=${tone}`);
      unmount();
    }
  });

  it("takes its size and corners from the theme", () => {
    render(<Badge>Draft</Badge>);
    expect(screen.getByText("Draft").parentElement).toHaveClass("text-caption", "corner-sm");
  });

  it("hides the icon from screen readers, so only the words are read", () => {
    render(
      <Badge tone="success" icon={<svg data-testid="mark" />}>
        Paid
      </Badge>,
    );
    expect(screen.getByTestId("mark").parentElement).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("Paid")).toBeInTheDocument();
  });

  it("is not a control: it has no role and cannot take focus", () => {
    render(<Badge>Draft</Badge>);
    const badge = screen.getByText("Draft").parentElement!;
    expect(badge.tagName).toBe("SPAN");
    expect(badge).not.toHaveAttribute("role");
    expect(badge).not.toHaveAttribute("tabindex");
  });

  it("passes other attributes and a ref to its element", () => {
    const ref = { current: null as HTMLSpanElement | null };
    render(
      <Badge ref={ref} title="Paid on 3 March">
        Paid
      </Badge>,
    );
    expect(ref.current).toHaveAttribute("title", "Paid on 3 March");
  });
});
