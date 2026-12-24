import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

describe("Popover", () => {
  it("renders free-form panel content when open (consumer owns the semantics)", () => {
    render(
      <Popover open>
        <PopoverTrigger>Status</PopoverTrigger>
        <PopoverContent>
          <div role="listbox" aria-label="Status">
            <button role="option" aria-selected="true">
              In Progress
            </button>
          </div>
        </PopoverContent>
      </Popover>,
    );
    expect(screen.getByRole("listbox", { name: "Status" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "In Progress" })).toHaveAttribute("aria-selected", "true");
  });
});
