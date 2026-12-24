import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Badge } from "./badge";

describe("Badge", () => {
  it("uses a signal token for the in-progress state, not the accent", () => {
    render(<Badge variant="in_progress">In Progress</Badge>);
    const el = screen.getByText("In Progress");
    expect(el.className).toContain("text-warn");
    expect(el.className).not.toContain("primary");
  });

  it("renders the done state on the ok token", () => {
    render(<Badge variant="done">Done</Badge>);
    expect(screen.getByText("Done").className).toContain("text-ok");
  });
});
