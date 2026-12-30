import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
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

  it("is one picture to a screen reader, with everyone's name, also those it does not draw", () => {
    render(<AvatarStack people={PEOPLE} />);
    expect(screen.getAllByRole("img")).toHaveLength(1);
    for (const letters of ["PS", "KR", "NS", "+2"]) expect(screen.getByText(letters).closest("[aria-hidden]")).not.toBeNull();
    expect(screen.getByRole("img")).toHaveAccessibleName("Pat Stone, Kim Reed, Noa Sample, Fay Chen, Tom Mills");
    expect(screen.queryByRole("group")).toBeNull();
  });

  it("reads `label` in place of the names", () => {
    render(<AvatarStack people={PEOPLE} label="The night team" />);
    expect(screen.getByRole("img")).toHaveAccessibleName("The night team");
  });

  it("is hidden from a screen reader with an empty `label`, and never a picture without a name", () => {
    const { container } = render(<AvatarStack people={PEOPLE} label="" />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector('[role="img"]')).toBeNull();
  });

  it("keeps a name given with aria-labelledby when `label` is empty", () => {
    render(
      <>
        <p id="team">The night team</p>
        <AvatarStack people={PEOPLE} label="" aria-labelledby="team" />
      </>,
    );
    expect(screen.getByRole("img")).toHaveAccessibleName("The night team");
  });

  it("keeps a name given with aria-label when `label` is empty", () => {
    render(<AvatarStack people={PEOPLE} label="" aria-label="The night team" />);
    expect(screen.getByRole("img")).toHaveAccessibleName("The night team");
  });

  it("shows a person's picture when they have one", () => {
    vi.stubGlobal("Image", class extends EventTarget { src = ""; complete = true; naturalWidth = 40; });
    const { container } = render(<AvatarStack people={[{ id: "1", name: "Pat Stone", src: "/a.png" }, { id: "2", name: "Kim Reed" }]} />);
    vi.unstubAllGlobals();
    expect([...container.querySelectorAll("img")].map((img) => img.getAttribute("src"))).toEqual(["/a.png"]);
    expect(screen.queryByText("PS")).toBeNull();
    expect(screen.getByText("KR")).toBeInTheDocument();
  });

  it("draws an agent as an agent", () => {
    const { container } = render(<AvatarStack people={[{ id: "1", name: "Review agent", kind: "agent" }]} />);
    expect(container.querySelector("[data-8gn1-avatar]")).toHaveClass("border-review", "corner-sm");
  });

  it("parts each disc from the one before it in the surface colour, the count as well", () => {
    const { container } = render(<AvatarStack people={PEOPLE} />);
    const discs = [...container.firstElementChild!.children];
    expect(discs).toHaveLength(4);
    for (const disc of discs) expect(disc).toHaveClass("ring-2", "ring-surface", "-ms-0");
  });

  it("gives the count the size and the letters of the avatars beside it", () => {
    for (const [size, steps, letters] of [["sm", 4, "letters-sm"], ["md", 5, "letters-md"], ["lg", 7, "letters-lg"]] as const) {
      const { container, unmount } = render(<AvatarStack people={PEOPLE} size={size} />);
      // The number stands in an element of its own inside the disc. The disc is as wide as an avatar, or wider.
      expect(screen.getByText("+2").parentElement).toHaveClass(`h-${steps}`, `min-w-${steps}`, letters, "font-semibold", "text-muted");
      expect(container.querySelector("[data-8gn1-avatar]")).toHaveClass(`size-${steps}`, letters);
      expect(container.innerHTML).not.toMatch(/text-\[|text-xs/);
      unmount();
    }
  });

  it("writes its name on its element, with no value", () => {
    const { container } = render(<AvatarStack people={PEOPLE} id="s" />);
    expect(container.querySelector("#s")).toHaveAttribute("data-8gn1-avatar-stack", "");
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
