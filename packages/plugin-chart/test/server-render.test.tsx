// @vitest-environment node
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { BarChart, PieChart, Series, Sparkline } from "@8gn1/plugin-chart";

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

  it("gives a pie its list, with each number and share, and its table", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const html = renderToString(<PieChart data={[{ kind: "Grain", t: 3 }, { kind: "Timber", t: 1 }]} name="kind" value="t" label="Cargo" />);
    for (const part of ["Cargo", "data-8gn1-chart-legend-entry", "75%", "<td>25%</td>"]) expect(html).toContain(part);
    expect(html).not.toContain("recharts");
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it("gives a sparkline whole, its line too, since nothing is measured", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const html = renderToString(
      <p>
        Landed <Sparkline data={[{ t: 3 }, { t: 1 }]} field="t" label="Cargo" />
      </p>,
    );
    for (const part of ["Cargo", 'd="M0 4.545L100 95.455"', ">Cargo: from 3 to 1, lowest 1, highest 3.</span>"]) expect(html).toContain(part);
    expect(html).not.toMatch(/<(div|table)/);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});
