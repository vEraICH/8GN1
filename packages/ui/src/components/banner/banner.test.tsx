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

  it("takes another icon in place of its own", () => {
    render(<Banner icon={<svg data-testid="own" />}>Word</Banner>);
    expect(screen.getByTestId("own")).toBeInTheDocument();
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
