import * as React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../src/components/dropdown-menu/dropdown-menu";
import { Field } from "../src/components/input/input";
import { Button } from "../src/components/button/button";

describe("A horizontal Field and an inline Button", () => {
  it("shows the label and a named value that opens its menu from the keyboard", async () => {
    render(
      <Field label="Status" orientation="horizontal">
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="inline" aria-label="Status: To do">To do</Button></DropdownMenuTrigger>
          <DropdownMenuContent><DropdownMenuItem>Done</DropdownMenuItem></DropdownMenuContent>
        </DropdownMenu>
      </Field>,
    );
    expect(screen.getByText("Status")).toBeInTheDocument();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Status: To do" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(await screen.findByRole("menuitem", { name: "Done" })).toBeInTheDocument();
  });
});
