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

describe("Switch follows the foundations", () => {
  const at = (checked: boolean) => {
    render(<Switch checked={checked} onCheckedChange={() => {}} label="Releases" />);
    const track = screen.getByRole("switch");
    return { track, thumb: track.firstElementChild as HTMLElement };
  };

  it("sizes its track and thumb in steps, with no pixel written", () => {
    const { track, thumb } = at(false);
    expect(track).toHaveClass("h-4", "w-7", "rounded-full");
    expect(thumb).toHaveClass("size-3", "left-0.5", "top-0.5");
    expect(track.className + thumb.className).not.toMatch(/\[\d+px\]/);
  });

  it("moves the thumb by three steps when on", () => {
    expect(at(true).thumb).toHaveClass("translate-x-3");
  });

  it("gives the thumb no shadow", () => {
    expect(at(false).thumb.className).not.toContain("shadow");
  });

  it("has the theme's focus ring and a touch area", () => {
    const { track } = at(false);
    expect(track).toHaveClass("focus-ring", "touch-area");
    expect(track.className).not.toContain("ring-2");
  });

  it("writes its name on its element, with no value", () => {
    expect(at(false).track.getAttribute("data-8gn1-switch")).toBe("");
  });
});
