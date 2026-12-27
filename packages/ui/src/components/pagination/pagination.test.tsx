import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { Pagination, type PaginationProps } from "./pagination";

function Live({ start = 1, onPageChange, ...props }: Partial<PaginationProps> & { start?: number }) {
  const [page, setPage] = React.useState(start);
  return (
    <Pagination
      pageCount={16}
      {...props}
      page={page}
      onPageChange={(n) => {
        setPage(n);
        onPageChange?.(n);
      }}
    />
  );
}
const button = (name: string) => screen.getByRole("button", { name });
const numbers = () => within(screen.getByRole("list")).getAllByRole("button").map((b) => b.textContent);

describe("Pagination", () => {
  it("is a named navigation that marks the page it is on", () => {
    render(<Live start={2} />);
    expect(screen.getByRole("navigation", { name: "Pages" })).toHaveAttribute("data-8gn1-pagination", "");
    expect(button("Page 2")).toHaveAttribute("aria-current", "page");
    expect(button("Page 1")).not.toHaveAttribute("aria-current");
  });

  it.each([
    [1, 5, "1 2 3 4 5"],
    [1, 16, "1 2 3 4 5 16"],
    [4, 16, "1 2 3 4 5 16"],
    [5, 16, "1 4 5 6 16"],
    [12, 16, "1 11 12 13 16"],
    [13, 16, "1 12 13 14 15 16"],
  ])("on page %i of %i shows %s", (page, pageCount, shown) => {
    render(<Live start={page} pageCount={pageCount} />);
    expect(numbers().join(" ")).toBe(shown);
  });

  it("reports the page asked for", async () => {
    const onPageChange = vi.fn();
    render(<Live start={5} onPageChange={onPageChange} />);
    await userEvent.click(button("Next"));
    await userEvent.click(button("Previous"));
    await userEvent.click(button("Page 16"));
    expect(onPageChange.mock.calls).toEqual([[6], [5], [16]]);
  });

  it("does not report the page it is already on, or one past an end", async () => {
    const onPageChange = vi.fn();
    render(<Live onPageChange={onPageChange} />);
    await userEvent.click(button("Previous"));
    await userEvent.click(button("Page 1"));
    expect(onPageChange).not.toHaveBeenCalled();
    expect(button("Previous")).toHaveAttribute("aria-disabled", "true");
  });

  it("keeps the focus on the button that reached the end", async () => {
    render(<Live start={4} pageCount={5} />);
    await userEvent.click(button("Next"));
    expect(button("Next")).toHaveFocus();
    expect(button("Next")).toHaveAttribute("aria-disabled", "true");
  });

  it("keeps the focus on a number that was pressed", async () => {
    render(<Live start={1} />);
    await userEvent.click(button("Page 5"));
    expect(button("Page 5")).toHaveFocus();
  });

  it("says the count when it is told how much there is", () => {
    render(<Live start={16} total={312} pageSize={20} />);
    expect(screen.getByText("301 to 312 of 312")).toHaveClass("max-sm:hidden");
  });

  it("shortens on a phone", () => {
    render(<Live start={2} />);
    expect(screen.getByRole("list")).toHaveClass("max-sm:hidden");
    expect(screen.getByText("Page 2 of 16")).toHaveClass("sm:hidden");
  });

  it("takes every word it draws or says", () => {
    render(
      <Live
        start={2}
        total={312}
        pageSize={20}
        label="Seiten"
        previousLabel="Zurück"
        nextLabel="Weiter"
        numberLabel={(n) => `Seite ${n}`}
        pageLabel={(n, of) => `Seite ${n} von ${of}`}
        countLabel={(from, to, total) => `${from} bis ${to} von ${total}`}
      />,
    );
    expect(screen.getByRole("navigation", { name: "Seiten" })).toBeInTheDocument();
    for (const name of ["Zurück", "Weiter", "Seite 1"]) expect(button(name)).toBeInTheDocument();
    expect(screen.getByText("Seite 2 von 16")).toBeInTheDocument();
    expect(screen.getByText("21 bis 40 von 312")).toBeInTheDocument();
  });

  it("draws nothing for one page or none", () => {
    const { container, rerender } = render(<Live pageCount={1} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<Live pageCount={0} />);
    expect(container).toBeEmptyDOMElement();
  });
});
