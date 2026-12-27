import { describe, expect, it } from "vitest";
import { variants } from "./variants";

const pick = variants(
  "base",
  { variant: { primary: "p", ghost: "g" }, size: { sm: "s", md: "m" } },
  { variant: "primary", size: "md" },
);

describe("variants", () => {
  it("uses the defaults when nothing is chosen", () => {
    expect(pick()).toBe("base p m");
    expect(pick({})).toBe("base p m");
  });
  it("takes what is chosen, option by option", () => {
    expect(pick({ size: "sm" })).toBe("base p s");
    expect(pick({ variant: "ghost", size: "sm" })).toBe("base g s");
  });
  it("treats null and undefined as not chosen", () => {
    expect(pick({ variant: null, size: undefined })).toBe("base p m");
  });
  it("leaves out an option whose classes are empty", () => {
    const plain = variants("b", { tone: { none: "", loud: "l" } }, { tone: "none" });
    expect(plain()).toBe("b");
    expect(plain({ tone: "loud" })).toBe("b l");
  });
});
