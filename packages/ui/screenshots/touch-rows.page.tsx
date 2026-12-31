import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { Button } from "../src/components/button/button";
import { SegmentedButton, SegmentedControl } from "../src/components/segmented/segmented";
import { Table, TableBody, TableCell, TableRow } from "../src/components/table/table";

// The page of touch-rows.spec.ts: a `Table` as it comes, with one button in a cell or three, and the large controls.
export function drawTable(size: "sm" | "md", many: boolean, density: "compact" | "comfortable") {
  const names = many ? ["Open", "Copy", "Drop"] : ["Open"];
  const root = document.body.appendChild(document.createElement("div"));
  flushSync(() =>
    createRoot(root).render(
      <div data-density={density} style={{ padding: 16 }}>
        <Table aria-label="Jobs">
          <TableBody>
            {[1, 2, 3].map((row) => (
              <TableRow key={row}>
                <TableCell>
                  {names.map((name) => (
                    <Button key={name} size={size} variant="secondary" data-row={row}>
                      {name}
                    </Button>
                  ))}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>,
    ),
  );
}

/** The large controls, far from each other. `step` is an app's own, tighter than a phone's. */
export function drawLarge(step?: string) {
  const root = document.body.appendChild(document.createElement("div"));
  flushSync(() =>
    createRoot(root).render(
      <div style={{ padding: 32, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 48, ...(step && { "--spacing": step }) }}>
        <div>
          <Button size="lg">Save</Button>
        </div>
        <div>
          <Button size="lg" iconOnly aria-label="Add">
            +
          </Button>
        </div>
        <SegmentedControl size="lg" aria-label="View">
          <SegmentedButton active>List</SegmentedButton>
          <SegmentedButton>Board</SegmentedButton>
        </SegmentedControl>
        {/* Narrow ones, with nothing between: each area reaches over the other. */}
        <div style={{ display: "flex" }}>
          {["Back", "Next"].map((name) => (
            <Button key={name} size="lg" iconOnly aria-label={name}>
              +
            </Button>
          ))}
        </div>
        {/* A place of the app's own. */}
        <Button size="lg" className="fixed" style={{ right: 8, bottom: 8 }}>
          New
        </Button>
      </div>,
    ),
  );
}
