// @vitest-environment node
// A server has no page and cannot know the browser. React 18 warns there about a layout effect, React 19 does not.
import * as React from "react";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

it("draws nothing on a server while it is closed, and logs nothing when it is open", () => {
  expect(typeof document).toBe("undefined");
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  const filters = (open: boolean) =>
    renderToString(
      <Popover defaultOpen={open}>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent aria-label="Filters">Body</PopoverContent>
      </Popover>,
    );
  expect(filters(false)).not.toContain("Body");
  expect(filters(true)).toContain('popover="auto"');
  expect(errors.mock.calls).toEqual([]);
  vi.restoreAllMocks();
});
