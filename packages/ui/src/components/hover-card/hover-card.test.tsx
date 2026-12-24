import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  HOVER_CARD_CLOSE_MS,
  HOVER_CARD_OPEN_MS,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "./hover-card";

describe("HoverCard", () => {
  it("renders structured preview content when open", () => {
    render(
      <HoverCard open>
        <HoverCardTrigger>TQA-13</HoverCardTrigger>
        <HoverCardContent>
          <div>
            <h4>Cutover runbook</h4>
            <p>Start has passed — still To do</p>
          </div>
        </HoverCardContent>
      </HoverCard>,
    );
    expect(screen.getByRole("heading", { name: "Cutover runbook" })).toBeInTheDocument();
    expect(screen.getByText("Start has passed — still To do")).toBeInTheDocument();
  });

  it("opens below and start-aligned by default", () => {
    // Not cosmetic on the timeline: the track to the RIGHT of a bar is where a forward dependency
    // connector runs, and an earlier change made hover reveal those connectors. Defaulting the card anywhere
    // else would let it cover what the same gesture just drew.
    render(
      <HoverCard open>
        <HoverCardTrigger>trigger</HoverCardTrigger>
        <HoverCardContent data-testid="card">preview</HoverCardContent>
      </HoverCard>,
    );
    const card = screen.getByTestId("card");
    expect(card).toHaveAttribute("data-side", "bottom");
    expect(card).toHaveAttribute("data-align", "start");
  });

  it("carries delays slow enough for a dense grid", () => {
    // A card that opens as fast as a tooltip chases the pointer across a chart; one that closes
    // instantly cannot be moved onto and read. These two numbers are the whole feel of the feature.
    expect(HOVER_CARD_OPEN_MS).toBeGreaterThanOrEqual(250);
    expect(HOVER_CARD_CLOSE_MS).toBeGreaterThanOrEqual(100);
  });
});
