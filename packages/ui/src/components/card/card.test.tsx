import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Dialog, DialogContent, DialogFooter, DialogTitle } from "../dialog/dialog";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./card";

describe("Card", () => {
  it("composes header, title and content", () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>TASK-018</CardTitle>
        </CardHeader>
        <CardContent>Workload view</CardContent>
      </Card>,
    );
    expect(screen.getByText("TASK-018")).toBeInTheDocument();
    expect(screen.getByText("Workload view")).toBeInTheDocument();
  });

  const all = () =>
    render(
      <Card>
        <CardHeader>
          <CardTitle>Title</CardTitle>
          <CardDescription>Description</CardDescription>
        </CardHeader>
        <CardContent>Body</CardContent>
        <CardFooter>Actions</CardFooter>
      </Card>,
    ).container;

  it("gives every part its name on its element, with no value", () => {
    const root = all();
    for (const part of ["card", "card-header", "card-title", "card-description", "card-content", "card-footer"]) {
      expect(root.querySelector(`[data-8gn1-${part}]`)?.getAttribute(`data-8gn1-${part}`), part).toBe("");
    }
  });

  it("makes its title a level 3 heading, which a level 2 heading must come before", () => {
    all();
    expect(screen.getByRole("heading", { level: 3, name: "Title" })).toBeInTheDocument();
  });

  it("lies on the page: the middle corner, a border and no shadow", () => {
    const card = all().firstElementChild!;
    expect(card).toHaveClass("corner-md", "border", "border-border");
    expect(card.className).not.toMatch(/shadow|rounded-/);
  });

  it("writes its words with the type ladder and the text roles", () => {
    all();
    expect(screen.getByText("Title")).toHaveClass("text-title", "role-strong");
    expect(screen.getByText("Description")).toHaveClass("text-small", "role-subtle");
  });

  it("wraps its footer's buttons by the classes a dialog's footer has", () => {
    const buttons = (el: Element) => el.className.split(" ").filter((name) => name.includes("[data-8gn1-button]") || name.includes(".control-"));
    const card = render(<CardFooter />).container.firstElementChild!;
    render(
      <Dialog open>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Berth plan</DialogTitle>
          <DialogFooter />
        </DialogContent>
      </Dialog>,
    );
    const dialog = document.querySelector("[data-8gn1-dialog-footer]")!;
    expect(buttons(card).length).toBeGreaterThan(10);
    expect(buttons(card)).toEqual(buttons(dialog));
    expect(card).toHaveClass("flex-wrap");
  });
});
