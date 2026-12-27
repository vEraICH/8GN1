import { describe, expect, it } from "vitest";
import * as ui from "./index";

describe("@8gn1/ui public API", () => {
  it("exports the core components + tokens", () => {
    for (const name of [
      "Button", "Input", "Textarea", "Field", "Card", "Avatar",
      "Tabs", "Dialog", "Toast", "Table", "Progress", "Workload",
      "THEMES",
    ]) {
      expect(ui).toHaveProperty(name);
    }
  });
});
