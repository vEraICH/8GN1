import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Switch } from "./switch";

/**
 * The DS switch.
 *
 * The visual is two spans and a transform, which jsdom cannot judge. What is worth pinning is the
 * contract around it: the role a screen reader announces, that the control is CONTROLLED (it reports
 * the next value and never flips itself, so a rejected write cannot leave the UI lying about server
 * state), and that a disabled switch is inert.
 */
describe("Switch", () => {
  it("announces as a switch, not a checkbox", () => {
    render(<Switch checked={false} onCheckedChange={() => {}} label="Releases" />);
    const el = screen.getByRole("switch", { name: "Releases" });
    expect(el).toBeInTheDocument();
    expect(el).toHaveAttribute("aria-checked", "false");
  });

  it("reflects `checked` rather than any internal state", () => {
    const { rerender } = render(<Switch checked={false} onCheckedChange={() => {}} label="Releases" />);
    expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "false");
    rerender(<Switch checked onCheckedChange={() => {}} label="Releases" />);
    expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "true");
  });

  it("reports the NEXT value and does not flip itself", () => {
    const onCheckedChange = vi.fn();
    render(<Switch checked={false} onCheckedChange={onCheckedChange} label="Releases" />);
    const el = screen.getByRole("switch");
    fireEvent.click(el);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    // Still off: the owner decides, so a write that fails leaves the UI honest.
    expect(el).toHaveAttribute("aria-checked", "false");
  });

  it("does not fire when disabled", () => {
    const onCheckedChange = vi.fn();
    render(<Switch checked onCheckedChange={onCheckedChange} label="Releases" disabled />);
    fireEvent.click(screen.getByRole("switch"));
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it("is a button, so it is keyboard-reachable without extra wiring", () => {
    render(<Switch checked={false} onCheckedChange={() => {}} label="Releases" />);
    expect(screen.getByRole("switch").tagName).toBe("BUTTON");
    expect(screen.getByRole("switch")).toHaveAttribute("type", "button");
  });
});
