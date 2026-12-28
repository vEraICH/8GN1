// @vitest-environment node
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "../components/hover-card/hover-card";
import { Hint, TooltipProvider } from "../components/tooltip/tooltip";

it("a server draws the controls alone, even of a card that is open, and React has nothing to complain about", () => {
  const said = vi.spyOn(console, "error").mockImplementation(() => {});
  const html = renderToString(
    <TooltipProvider>
      <Hint label="Words">
        <button type="button">Control</button>
      </Hint>
      <HoverCard defaultOpen>
        <HoverCardTrigger href="#map">Link</HoverCardTrigger>
        <HoverCardContent>Details</HoverCardContent>
      </HoverCard>
    </TooltipProvider>,
  );
  expect(html).toContain("Control");
  expect(html).toContain("Link");
  expect(html).not.toContain("Words");
  expect(html).not.toContain("Details");
  expect(said).not.toHaveBeenCalled();
  said.mockRestore();
});
