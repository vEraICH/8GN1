import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChartEmpty } from "@8gn1/plugin-chart";

describe("ChartEmpty", () => {
  it("is named by its title and says there is no data", () => {
    render(<ChartEmpty label="Deals won" />);
    expect(screen.getByRole("figure", { name: "Deals won" })).toHaveTextContent("No data");
  });

  it("takes its own words", () => {
    render(<ChartEmpty label="Deals won" description="This year" emptyLabel="Nothing yet" />);
    const figure = screen.getByRole("figure", { name: "Deals won" });
    expect(figure).toHaveTextContent("This year");
    expect(figure).toHaveTextContent("Nothing yet");
    expect(figure).not.toHaveTextContent("No data");
  });
});
