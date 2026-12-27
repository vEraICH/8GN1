import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../src/components/dropdown-menu/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "../src/components/popover/popover";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "../src/components/hover-card/hover-card";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../src/components/tooltip/tooltip";

/**
 * Floating panels animate, and they animate from their trigger.
 *
 * Two problems this pins down. The tooltip carried `animate-in`/`animate-out`, utilities from the
 * tailwindcss-animate plugin, which is not installed — so the classes compiled to nothing and the
 * tooltip never animated despite the source saying it did. And dropdown, popover and hover card had
 * no motion at all while the modal animated, so floating surfaces disagreed with each other.
 *
 * The transform-origin assertions are the ones with teeth. A panel that scales from its own centre
 * looks unrelated to the control that opened it; scaling from the trigger is what makes it read as
 * having come *out of* that control. Each Radix primitive publishes its origin under a different
 * variable name, so a shared class cannot supply it and each component must be checked.
 */

const ORIGIN = (primitive: string) => `origin-[var(--radix-${primitive}-content-transform-origin)]`;

describe("floating panel motion", () => {
  it("dropdown animates and scales from its trigger", () => {
    render(
      <DropdownMenu open>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>item</DropdownMenuContent>
      </DropdownMenu>,
    );
    const panel = screen.getByText("item");
    expect(panel.className).toContain("data-[state=open]:animate-panel-in");
    expect(panel.className).toContain("data-[state=closed]:animate-panel-out");
    expect(panel.className).toContain(ORIGIN("dropdown-menu"));
  });

  it("popover animates and scales from its trigger", () => {
    render(
      <Popover open>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent>body</PopoverContent>
      </Popover>,
    );
    const panel = screen.getByText("body");
    expect(panel.className).toContain("animate-panel-in");
    // Popover stands on our own placing (lib/place.ts), which writes the point itself: the middle of the trigger, on
    // the edge that faces it. jsdom gives every element the size 0, so here that is the corner.
    expect(panel.style.transformOrigin).toBe("0px 0%");
  });

  it("hover card animates and scales from its trigger, keeping its own width", () => {
    render(
      <HoverCard open>
        <HoverCardTrigger>Open</HoverCardTrigger>
        <HoverCardContent>preview</HoverCardContent>
      </HoverCard>,
    );
    const panel = screen.getByText("preview");
    expect(panel.className).toContain("animate-panel-in");
    expect(panel.style.transformOrigin).toBe("0px 0%"); // written by our own placing, as for the popover
    expect(panel).toHaveClass("w-80"); // motion must not have displaced its chrome
  });

  it("tooltip animates only the DELAYED open, never the instant one", () => {
    render(
      <TooltipProvider>
        <Tooltip open>
          <TooltipTrigger>Group</TooltipTrigger>
          <TooltipContent>label</TooltipContent>
        </Tooltip>
      </TooltipProvider>,
    );
    const tip = screen.getByText("label");
    // `delayed-open` is the tooltip that waited; `instant-open` is one opened inside the skip
    // window while sweeping a toolbar. Animating the latter would make that sweep flicker.
    expect(tip.className).toContain("data-[state=delayed-open]:animate-panel-in");
    expect(tip.className).not.toContain("data-[state=instant-open]");
    expect(tip.style.transformOrigin).toBe("0px 0%"); // written by our own placing: it has no room above, so it lies below
  });
});

/**
 * The durable guard. `animate-in` / `animate-out` look like real Tailwind utilities and are not —
 * they need a plugin this repo does not install, so they fail SILENTLY, which is exactly how the
 * tooltip shipped a no-op animation for as long as it did. Anyone reintroducing them gets a failure
 * naming the file instead of a component that quietly does nothing.
 */
describe("no component relies on the uninstalled tailwindcss-animate utilities", () => {
  it("finds no animate-in / animate-out anywhere in the Design System", () => {
    const dir = join(__dirname, "../src/components");
    const offenders: string[] = [];
    for (const f of readdirSync(dir, { recursive: true }) as string[]) {
      if (!f.endsWith(".tsx") || f.endsWith(".test.tsx")) continue;
      const src = readFileSync(join(dir, f), "utf8");
      // Match the bare utilities only — `animate-panel-in` and friends are ours and are fine.
      if (/(?:^|[\s"'`:])animate-(?:in|out)(?:[\s"'`]|$)/.test(src)) offenders.push(f);
    }
    expect(offenders).toEqual([]);
  });
});
