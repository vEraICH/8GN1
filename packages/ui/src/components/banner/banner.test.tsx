import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Banner } from "./banner";

describe("Banner", () => {
  it("is neutral by default, a status, and says its tone on its element", () => {
    render(<Banner title="Read only">Locked while an import runs.</Banner>);
    const banner = screen.getByRole("status");
    expect(banner).toHaveClass("bg-neutral-bg", "corner-md");
    expect(banner).toHaveAttribute("data-8gn1-banner", "tone=neutral");
    expect(banner).toHaveTextContent("Read only");
    expect(banner).toHaveTextContent("Locked while an import runs.");
  });

  it("wears each tone's fill", () => {
    for (const tone of ["success", "warning", "accent"] as const) {
      const { unmount } = render(<Banner tone={tone}>Word</Banner>);
      expect(screen.getByRole("status")).toHaveClass(`bg-${tone}-bg`);
      unmount();
    }
  });

  it("announces a danger at once, as an alert", () => {
    render(<Banner tone="danger" title="Import failed" />);
    expect(screen.getByRole("alert")).toHaveClass("bg-danger-bg");
  });

  it("keeps its words in the page's own text colour, never the tone's", () => {
    render(
      <Banner tone="danger" title="Import failed">
        Row 14 has no email address.
      </Banner>,
    );
    expect(screen.getByText("Import failed")).toHaveClass("role-strong");
    expect(screen.getByText("Row 14 has no email address.")).toHaveClass("role-default");
  });

  it("draws an icon for every tone and hides it from screen readers", () => {
    for (const tone of ["neutral", "success", "warning", "danger", "accent"] as const) {
      const { container, unmount } = render(<Banner tone={tone}>Word</Banner>);
      const icon = container.querySelector('[data-part="icon"]')!;
      expect(icon).toHaveAttribute("aria-hidden", "true");
      expect(icon.querySelector("svg")).not.toBeNull();
      unmount();
    }
  });

  it("draws a danger in an octagon, a warning in a triangle, and the rest in a circle", () => {
    const drawing = (tone: "neutral" | "success" | "warning" | "danger" | "accent") => {
      const { container, unmount } = render(<Banner tone={tone}>Word</Banner>);
      const svg = container.querySelector('[data-part="icon"] svg')!;
      const found = { circle: svg.querySelector("circle") !== null, paths: [...svg.querySelectorAll("path")].map((path) => path.getAttribute("d")!) };
      unmount();
      return found;
    };
    for (const tone of ["neutral", "success", "accent"] as const) expect(drawing(tone).circle, tone).toBe(true);
    // Neutral and accent have the "i", success the tick.
    expect(drawing("accent").paths).toEqual(drawing("neutral").paths);
    expect(drawing("success").paths).not.toEqual(drawing("neutral").paths);
    expect(drawing("warning")).toEqual({ circle: false, paths: ["M12 4 3 19.5h18z", "M12 10v4.5M12 17.2v.1"] });
    // Eight sides, and the "!" it had.
    expect(drawing("danger")).toEqual({ circle: false, paths: ["M8.27 3h7.46L21 8.27v7.46L15.73 21H8.27L3 15.73V8.27z", "M12 7.5v5.5M12 16.2v.1"] });
  });

  it("takes another icon in place of its own, in every tone", () => {
    for (const tone of ["neutral", "success", "warning", "danger", "accent"] as const) {
      const { container, unmount } = render(
        <Banner tone={tone} icon={<svg data-testid="own" />}>
          Word
        </Banner>,
      );
      expect(container.querySelectorAll('[data-part="icon"] svg')).toHaveLength(1);
      expect(screen.getByTestId("own"), tone).toBeInTheDocument();
      unmount();
    }
  });

  it("has no close button unless onClose is passed", () => {
    render(<Banner>Word</Banner>);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows a named close button and calls onClose; it does not hide itself", () => {
    const onClose = vi.fn();
    render(
      <Banner onClose={onClose} closeLabel="Close the note">
        Word
      </Banner>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Close the note" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("shows the action under the words", () => {
    render(<Banner action={<button type="button">Add seats</button>}>Word</Banner>);
    expect(screen.getByRole("button", { name: "Add seats" })).toBeInTheDocument();
  });
});
