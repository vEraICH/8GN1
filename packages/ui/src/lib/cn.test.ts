import { describe, expect, it } from "vitest";
import { cn } from "./cn";

describe("cn", () => {
  it("merges conditional classes and dedupes conflicting tailwind utilities", () => {
    expect(cn("px-2", false && "hidden", "px-4")).toBe("px-4");
    expect(cn("text-foreground", ["font-medium"])).toBe("text-foreground font-medium");
  });
});

describe("cn and the theme's own class names", () => {
  it("keeps a type step beside a text colour, in either order", () => {
    for (const step of ["text-caption", "text-small", "text-body", "text-title", "text-heading"]) {
      expect(cn(step, "text-muted")).toBe(`${step} text-muted`);
      expect(cn("text-muted", step)).toBe(`text-muted ${step}`);
    }
  });

  it("keeps a tone's text shade beside a type step, and lets a later colour replace it", () => {
    expect(cn("text-caption", "text-success-text")).toBe("text-caption text-success-text");
    expect(cn("text-success-text", "text-danger-text")).toBe("text-danger-text");
    expect(cn("bg-success-bg", "bg-accent-bg")).toBe("bg-accent-bg");
  });

  it("lets a later size replace an earlier one, old names and new", () => {
    expect(cn("text-sm", "text-small")).toBe("text-small");
    expect(cn("text-small", "text-body")).toBe("text-body");
    expect(cn("text-body", "text-xs")).toBe("text-xs");
  });

  it("treats a control height as a height", () => {
    expect(cn("h-8", "control-md")).toBe("control-md");
    expect(cn("control-md", "h-8")).toBe("h-8");
    expect(cn("control-sm", "control-lg")).toBe("control-lg");
    expect(cn("size-8", "control-md")).toBe("control-md");
  });

  it("lets a control height set the text size, and a later size change it", () => {
    expect(cn("text-small", "control-md")).toBe("control-md");
    expect(cn("control-md", "text-small")).toBe("control-md text-small");
    expect(cn("control-md", "text-muted")).toBe("control-md text-muted");
  });

  it("treats an avatar's letters as a size, and one replaces the other", () => {
    expect(cn("letters-sm", "letters-lg")).toBe("letters-lg");
    expect(cn("text-small", "letters-md", "text-muted")).toBe("letters-md text-muted");
    expect(cn("letters-md", "text-small")).toBe("text-small");
  });

  it("treats a corner as a corner", () => {
    expect(cn("rounded-[6px]", "corner-sm")).toBe("corner-sm");
    expect(cn("corner-md", "rounded-full")).toBe("rounded-full");
    expect(cn("corner-sm", "corner-lg")).toBe("corner-lg");
  });

  it("treats a role as a colour and a weight together", () => {
    expect(cn("text-muted", "role-strong")).toBe("role-strong");
    expect(cn("font-medium", "role-default")).toBe("role-default");
    expect(cn("role-subtle", "role-strong")).toBe("role-strong");
    expect(cn("role-subtle", "text-small")).toBe("role-subtle text-small");
    expect(cn("text-small", "role-subtle")).toBe("text-small role-subtle");
    expect(cn("role-default", "text-danger")).toBe("text-danger");
  });

  it("keeps the label whole, and lets a later size or role replace it", () => {
    expect(cn("text-small", "text-label")).toBe("text-label");
    expect(cn("text-muted", "text-label")).toBe("text-label");
    expect(cn("role-strong", "text-label")).toBe("text-label");
    expect(cn("text-label", "truncate")).toBe("text-label truncate");
    expect(cn("text-label", "text-body")).toBe("text-body");
  });

  it("lets one focus ring replace the other", () => {
    expect(cn("focus-ring", "focus-ring-inside")).toBe("focus-ring-inside");
    expect(cn("focus-ring-inside", "focus-ring")).toBe("focus-ring");
  });

  it("treats the dialog border as a whole border, and lets a later colour change it", () => {
    expect(cn("border border-border", "border-dialog")).toBe("border-dialog");
    expect(cn("border-dialog", "border-danger")).toBe("border-dialog border-danger");
    expect(cn("border-dialog", "focus-ring")).toBe("border-dialog focus-ring");
  });

  it("lets one of the forced edges replace another, also behind the same variant", () => {
    expect(cn("forced-edge", "forced-edge-2")).toBe("forced-edge-2");
    expect(cn("forced-edge-2", "forced-edge")).toBe("forced-edge");
    expect(cn("forced-edge", "forced-no-edge")).toBe("forced-no-edge");
    expect(cn("forced-no-edge", "forced-edge")).toBe("forced-edge");
    expect(cn("aria-invalid:forced-edge", "aria-invalid:forced-edge-2")).toBe("aria-invalid:forced-edge-2");
    expect(cn("forced-edge", "aria-invalid:forced-edge-2")).toBe("forced-edge aria-invalid:forced-edge-2");
  });

  it("lets what is chosen replace a forced line, and the other way round", () => {
    expect(cn("forced-line", "forced-chosen")).toBe("forced-chosen");
    expect(cn("forced-chosen", "forced-line")).toBe("forced-line");
  });

  it("keeps each forced class beside the others and beside the plain classes, in either order", () => {
    const plain = "border border-transparent bg-surface text-muted outline-2 forced-color-adjust-auto";
    for (const forced of ["forced-chosen", "forced-edge", "forced-edge-2", "forced-no-edge", "forced-line", "forced-waiting"]) {
      expect(cn(forced, plain)).toBe(`${forced} ${plain}`);
      expect(cn(plain, forced)).toBe(`${plain} ${forced}`);
      expect(cn(forced, forced)).toBe(forced);
    }
    expect(cn("forced-chosen", "forced-edge", "forced-waiting")).toBe("forced-chosen forced-edge forced-waiting");
  });

  it("treats a mirrored drawing as a scale, and leaves a turn and a move beside it", () => {
    expect(cn("mirrored", "scale-50")).toBe("scale-50");
    expect(cn("scale-x-50", "mirrored")).toBe("mirrored");
    // Side by side the stylesheet would decide, and `mirrored` stands later there: the caller's class would do nothing.
    for (const own of ["-scale-x-100", "scale-x-50", "scale-y-50"]) expect(cn("mirrored", own)).toBe(own);
    expect(cn("mirrored", "rotate-90 translate-x-1")).toBe("mirrored rotate-90 translate-x-1");
    expect(cn("mirrored", "hover:scale-110")).toBe("mirrored hover:scale-110");
  });

  it("leaves the classes that are not sizes, heights or corners alone", () => {
    expect(cn("touch-area", "never-compact", "contents")).toBe("touch-area never-compact contents");
  });
});

describe("cn() with what is disabled under forced colours", () => {
  it("keeps forced-off beside the other forced classes, behind the same state", () => {
    for (const other of ["forced-chosen", "forced-line", "forced-edge", "forced-edge-2", "forced-no-edge", "forced-waiting"]) {
      const both = `disabled:${other} disabled:forced-off`;
      expect(cn(both)).toBe(both);
      expect(cn("disabled:forced-off", `disabled:${other}`)).toBe(`disabled:forced-off disabled:${other}`);
    }
    expect(cn("disabled:forced-off disabled:opacity-60", "disabled:forced-off")).toBe("disabled:opacity-60 disabled:forced-off");
  });
});
