import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Placeholder } from "../src/index";

describe("Placeholder", () => {
  it("renders and passes attributes through", () => {
    render(<Placeholder title="stand-in">hello</Placeholder>);
    const el = screen.getByText("hello");
    expect(el).toBeInTheDocument();
    expect(el).toHaveAttribute("title", "stand-in");
    expect(el).toHaveAttribute("data-8gn1", "placeholder");
  });

  it("receives user events", async () => {
    const onClick = vi.fn();
    render(<Placeholder onClick={onClick}>press</Placeholder>);
    await userEvent.click(screen.getByText("press"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
