// @vitest-environment node
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { BarChart, Series } from "@8gn1/plugin-chart";

describe("on a server", () => {
  it("gives the name, the legend, the place of the drawing and the numbers, and React says nothing", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const html = renderToString(
      <BarChart data={[{ month: "May", won: 1200, lost: 3 }]} x="month" label="Deals, by month" size="sm">
        <Series field="won" label="Won" />
        <Series field="lost" label="Lost" />
      </BarChart>,
    );
    for (const part of ["Deals, by month", "data-8gn1-chart-legend-entry", "h-40", "<td>1,200</td>"]) expect(html).toContain(part);
    expect(html).not.toContain("recharts");
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});
