// @vitest-environment node
import * as React from "react";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./dropdown-menu";

it("draws the trigger on a server, open or not, and logs nothing", () => {
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  const menu = (open: boolean) =>
    renderToString(
      <DropdownMenu defaultOpen={open}>
        <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Rename</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
  expect(menu(false)).toContain('aria-haspopup="menu"');
  expect(menu(true)).toContain('aria-expanded="true"');
  expect(menu(true)).not.toContain("Rename"); // the menu needs a page to stand in
  expect(errors.mock.calls).toEqual([]);
  vi.restoreAllMocks();
});
