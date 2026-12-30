import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table";

describe("Table", () => {
  it("renders a task row inside an accessible table", () => {
    render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Key</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>TASK-018</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Key" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "TASK-018" })).toBeInTheDocument();
  });

  it("gives the caller the table, not its frame", () => {
    const ref = { current: null as HTMLTableElement | null };
    render(<Table ref={ref} className="mine" />);
    expect(ref.current).toBe(screen.getByRole("table"));
    expect(ref.current).toHaveClass("mine");
  });

  it("positions its frame, so a visually hidden heading cannot widen the page", () => {
    const { container } = render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
      </Table>,
    );
    const frame = container.firstElementChild!;
    expect(frame.className).toContain("overflow-x-auto");
    expect(frame.className).toContain("relative");
  });

  const all = () =>
    render(
      <Table id="people">
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>Robin</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    ).container;

  // What the verifier and table.md rest on: these are a table, its rows and its cells.
  it("draws the platform's own table elements, each with its name and no value", () => {
    const root = all();
    for (const [part, tag] of [["table", "TABLE"], ["table-header", "THEAD"], ["table-body", "TBODY"], ["table-row", "TR"], ["table-head", "TH"], ["table-cell", "TD"]] as const) {
      const el = root.querySelector(`[data-8gn1-${part}]`);
      expect(el?.tagName, part).toBe(tag);
      expect(el?.getAttribute(`data-8gn1-${part}`), part).toBe("");
    }
    // The name and the caller's attributes are on the same element.
    expect(root.querySelector("table")).toHaveAttribute("id", "people");
  });

  it("stands in a frame with the middle corner, a border and no shadow", () => {
    const frame = all().firstElementChild!;
    expect(frame).toHaveClass("corner-md", "border", "border-border");
    expect(frame.className).not.toMatch(/shadow|rounded-/);
  });

  it("writes with the type ladder and the text roles, and takes its room in steps", () => {
    all();
    expect(screen.getByRole("table")).toHaveClass("text-body");
    expect(screen.getByRole("columnheader")).toHaveClass("text-small", "role-subtle", "px-3", "py-2");
    expect(screen.getByRole("cell")).toHaveClass("tabular-nums", "px-3", "py-3");
  });

  it("gives a body row no height of its own, so it follows the density of its region", () => {
    const root = all();
    const row = root.querySelector("tbody tr")!;
    for (const el of [row, row.querySelector("td")!]) {
      expect(el.className).not.toMatch(/(^|\s)(min-h|max-h|h|size)-|control-/);
      expect(el).not.toHaveAttribute("style");
      expect(el).not.toHaveAttribute("height");
    }
  });

  it("gives a cell no colour of its own, so the one the caller writes is the one it has", () => {
    all();
    expect(screen.getByRole("cell").className).not.toMatch(/role-|text-(foreground|muted)/);
  });
});
