import { describe, expect, it } from "vitest";
import { cn } from "./cn";

describe("cn", () => {
  it("merges conditional classes and dedupes conflicting tailwind utilities", () => {
    expect(cn("px-2", false && "hidden", "px-4")).toBe("px-4");
    expect(cn("text-foreground", ["font-medium"])).toBe("text-foreground font-medium");
  });
});
