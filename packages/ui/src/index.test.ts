import { describe, expect, it } from "vitest";
import * as ui from "./index";

describe("@8gn1/ui public API", () => {
  it("exports the core components + work-item icons + tokens", () => {
    for (const name of [
      "Button", "Input", "Textarea", "Field", "Badge", "Card", "Avatar",
      "Tabs", "Dialog", "Toast", "Table", "Progress", "Workload",
      "StateIcon", "PriorityIcon", "THEMES",
    ]) {
      expect(ui).toHaveProperty(name);
    }
  });
});
