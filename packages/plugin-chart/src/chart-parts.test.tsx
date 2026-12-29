import { describe, expect, it, vi } from "vitest";
import { ReferenceLine, Series } from "@8gn1/plugin-chart";
import { readParts } from "./chart-parts";

const many = (count: number) => Array.from({ length: count }, (_, i) => <Series key={i} field={`f${i}`} label={`F${i}`} />);

describe("the parts inside a chart", () => {
  it("are read in the order they are written, through a list, a fragment and a condition", () => {
    const { series, references } = readParts(
      "BarChart",
      <>
        <Series field="a" label="A" />
        {many(2)}
        {false}
        {null}
        <>
          <ReferenceLine at={3} label="Goal" />
          <Series field="z" label="Z" as="line" />
        </>
      </>,
    );
    expect(series.map((one) => one.field)).toEqual(["a", "f0", "f1", "z"]);
    expect(references).toEqual([{ at: 3, label: "Goal" }]);
  });

  it("refuses a seventh series in development, and takes six", () => {
    expect(readParts("BarChart", many(6)).series).toHaveLength(6);
    expect(() => readParts("BarChart", many(7))).toThrow(/six is the most/);
  });

  it("refuses a chart without a series, and anything else inside", () => {
    expect(() => readParts("BarChart", null)).toThrow(/give it a <Series>/);
    expect(readParts("BarChart", null, true).series).toEqual([]);
    expect(() => readParts("BarChart", [<Series key="a" field="a" label="A" />, <p key="p">Hello</p>])).toThrow(/nothing else/);
    expect(() => readParts("BarChart", "Hello")).toThrow(/nothing else/);
  });

  it("says nothing in production, and does not stop the page", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(readParts("BarChart", many(7)).series).toHaveLength(7);
    vi.unstubAllEnvs();
  });
});
