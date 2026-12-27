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

  it("treats a corner as a corner", () => {
    expect(cn("rounded-[6px]", "corner-sm")).toBe("corner-sm");
    expect(cn("corner-md", "rounded-full")).toBe("rounded-full");
    expect(cn("corner-sm", "corner-lg")).toBe("corner-lg");
  });

  it("leaves the classes that are not sizes, heights or corners alone", () => {
    expect(cn("touch-area", "never-compact", "contents")).toBe("touch-area never-compact contents");
  });
});
