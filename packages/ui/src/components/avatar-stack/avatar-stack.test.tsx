import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AvatarStack, initials } from "./avatar-stack";

const PEOPLE = [
  { id: "1", name: "Pat Stone" },
  { id: "2", name: "Kim Reed" },
  { id: "3", name: "Noa Sample" },
  { id: "4", name: "Fay Chen" },
  { id: "5", name: "Tom Mills" },
];

describe("AvatarStack", () => {
  it("shows the first `max` faces and counts the rest — never a silent truncation", () => {
    render(<AvatarStack people={PEOPLE} />);
    expect(screen.getByText("PS")).toBeInTheDocument();
    expect(screen.getByText("KR")).toBeInTheDocument();
    expect(screen.getByText("NS")).toBeInTheDocument();
    expect(screen.queryByText("FC")).not.toBeInTheDocument();
    // The whole reason this is a component: the hand-rolled version dropped two people in silence.
    expect(screen.getByText("+2")).toBeInTheDocument();
  });

  it("omits the overflow disc when everyone fits", () => {
    render(<AvatarStack people={PEOPLE.slice(0, 2)} />);
    expect(screen.queryByText(/^\+/)).not.toBeInTheDocument();
  });

  it("names everyone in one group label, including the people it does not draw", () => {
    render(<AvatarStack people={PEOPLE} />);
    const group = screen.getByRole("group");
    expect(group).toHaveAttribute("aria-label", expect.stringContaining("Fay Chen"));
  });

  it("keeps the agent distinction the DS spends its colour on", () => {
    render(<AvatarStack people={[{ id: "1", name: "Claude Code", kind: "agent" }]} />);
    // The fallback text sits inside the Avatar root, so assert on the root itself.
    expect(screen.getByRole("group").firstElementChild?.className).toContain("border-review");
  });

  it("rings each disc in the surface colour so the stack reads as separate people", () => {
    render(<AvatarStack people={PEOPLE.slice(0, 2)} />);
    expect(screen.getByRole("group").firstElementChild?.className).toContain("ring-surface");
  });

  it("renders nothing at all for an empty list", () => {
    const { container } = render(<AvatarStack people={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("initials", () => {
  it("takes the first letter of the first two words, uppercased", () => {
    expect(initials("Pat Stone")).toBe("PS");
    expect(initials("chayanuch thongsukmark")).toBe("CT");
  });

  it("handles one word, extra spaces and a long name", () => {
    expect(initials("Admin")).toBe("A");
    expect(initials("  Noa   Sample  ")).toBe("NS");
    expect(initials("Maria de los Angeles Cruz")).toBe("MD");
  });

  // The behaviour this function did NOT have before the consolidation, and the reason the
  // consolidation could not simply delete the app-side copies: two of them returned "?" here, and
  // an Avatar with an empty fallback renders a blank disc that reads as a bug rather than as
  // "nobody knows who this is".
  it("falls back to ? rather than an empty disc when there is no name", () => {
    expect(initials("")).toBe("?");
    expect(initials("   ")).toBe("?");
  });
});
