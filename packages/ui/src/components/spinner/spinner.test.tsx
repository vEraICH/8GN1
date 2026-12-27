import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Spinner } from "./spinner";

describe("Spinner", () => {
  it("is named for a screen reader", () => {
    render(<Spinner />);
    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
  });

  it("takes another name", () => {
    render(<Spinner label="Loading the report" />);
    expect(screen.getByRole("status", { name: "Loading the report" })).toBeInTheDocument();
  });

  it("is sized in steps, turns, and stands still for reduced motion", () => {
    render(<Spinner />);
    const el = screen.getByRole("status");
    expect(el).toHaveClass("size-4", "animate-spin", "motion-reduce:animate-none");
    expect(el).not.toHaveAttribute("width");
    expect(el.getAttribute("data-8gn1-spinner")).toBe("");
  });
});
