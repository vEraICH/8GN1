import * as React from "react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DropdownMenu, DropdownMenuTrigger } from "../dropdown-menu/dropdown-menu";
import { Button } from "./button";

describe("Button", () => {
  it("renders a button with the primary variant by default", () => {
    render(<Button>Create task</Button>);
    const btn = screen.getByRole("button", { name: "Create task" });
    expect(btn).toHaveClass("bg-primary");
  });

  it("applies the destructive variant", () => {
    render(<Button variant="destructive">Delete</Button>);
    expect(screen.getByRole("button", { name: "Delete" })).toHaveClass("bg-danger");
  });

  it("renders as its child element when asChild is set", () => {
    render(
      <Button asChild>
        <a href="/x">Open</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Open" });
    expect(link).toHaveClass("bg-primary");
  });

  it("is disabled when the disabled prop is set", () => {
    render(<Button disabled>Save</Button>);
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("takes its height from the theme, by the one set of size names", () => {
    render(
      <>
        <Button size="xs">A</Button>
        <Button size="sm">B</Button>
        <Button>C</Button>
        <Button size="lg">D</Button>
      </>,
    );
    expect(screen.getByRole("button", { name: "A" })).toHaveClass("control-xs");
    expect(screen.getByRole("button", { name: "B" })).toHaveClass("control-sm");
    expect(screen.getByRole("button", { name: "C" })).toHaveClass("control-md");
    expect(screen.getByRole("button", { name: "D" })).toHaveClass("control-lg");
  });

  it("is a square at its own size when iconOnly is set", () => {
    render(
      <Button size="sm" iconOnly aria-label="Add">
        <svg />
      </Button>,
    );
    const btn = screen.getByRole("button", { name: "Add" });
    expect(btn).toHaveClass("control-sm", "aspect-square", "px-0");
    expect(btn).not.toHaveClass("px-2");
  });

  it("writes its name and its variant on its element", () => {
    render(
      <>
        <Button>Save</Button>
        <Button variant="ghost">Cancel</Button>
        <Button asChild variant="outline">
          <a href="/x">Open</a>
        </Button>
      </>,
    );
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute("data-8gn1-button", "variant=primary");
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveAttribute("data-8gn1-button", "variant=ghost");
    expect(screen.getByRole("link", { name: "Open" })).toHaveAttribute("data-8gn1-button", "variant=outline");
  });

  it("has no shadow and draws its focus ring as an outline", () => {
    render(<Button variant="secondary">Duplicate</Button>);
    const btn = screen.getByRole("button", { name: "Duplicate" });
    expect(btn.className).not.toMatch(/shadow|ring-/);
    expect(btn).toHaveClass("focus-ring", "corner-sm");
  });
});

describe("Button while loading", () => {
  const button = () => screen.getByRole("button", { name: "Save" });

  it("keeps its name and says it is busy and off, without losing focus", () => {
    render(<Button loading>Save</Button>);
    expect(button()).toHaveAttribute("aria-busy", "true");
    expect(button()).toHaveAttribute("aria-disabled", "true");
    expect(button()).not.toBeDisabled();
    button().focus();
    expect(button()).toHaveFocus();
  });

  it("keeps its words in place, unseen, under a spinner", () => {
    render(<Button loading>Save</Button>);
    expect(screen.getByText("Save")).toHaveClass("opacity-0", "gap-1.5");
    const spinner = button().querySelector("[data-8gn1-spinner]")!;
    expect(spinner.parentElement).toHaveAttribute("aria-hidden", "true");
    expect(button()).toHaveClass("relative");
  });

  it("takes no press, from the pointer or the keyboard", async () => {
    const onClick = vi.fn();
    const onPointerDown = vi.fn();
    const onKeyDown = vi.fn();
    const outside = vi.fn();
    const user = userEvent.setup();
    render(
      <div onClick={outside}>
        <Button loading onClick={onClick} onPointerDown={onPointerDown} onKeyDown={onKeyDown}>
          Save
        </Button>
      </div>,
    );
    await user.click(button());
    await user.keyboard("{Enter} {ArrowDown}");
    expect(onClick).not.toHaveBeenCalled();
    expect(onPointerDown).not.toHaveBeenCalled();
    expect(onKeyDown).not.toHaveBeenCalled();
    expect(outside).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(onKeyDown).toHaveBeenCalledOnce();
  });

  it("does not send its form, by a press or by Enter in a field", async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const user = userEvent.setup();
    render(
      <form onSubmit={onSubmit}>
        <input aria-label="Name" />
        <Button type="submit" loading>
          Save
        </Button>
      </form>,
    );
    await user.click(button());
    await user.type(screen.getByLabelText("Name"), "x{Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("is as before when not loading", () => {
    render(<Button loading={false}>Save</Button>);
    expect(button()).not.toHaveAttribute("aria-busy");
    expect(button()).not.toHaveAttribute("aria-disabled");
    expect(button().querySelector("span")).toBeNull();
  });

  it("does nothing on a link", () => {
    render(
      <Button asChild loading>
        <a href="#x">Open</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Open" });
    expect(link).not.toHaveAttribute("aria-busy");
    expect(link.querySelector("svg")).toBeNull();
  });

  it("shows an inline value as text: no frame at rest, its words at the left, as wide as it is given", () => {
    render(<Button variant="inline">Robin Stone</Button>);
    const b = screen.getByRole("button", { name: "Robin Stone" });
    expect(b).toHaveClass("font-normal", "text-foreground", "justify-start", "border-transparent", "-ml-2", "control-md");
    expect(b).not.toHaveClass("font-medium", "px-3");
    expect(b).toHaveAttribute("type", "button");
  });

  it("lets an inline value with nothing chosen be in the placeholder colour", () => {
    render(<Button variant="inline" className="text-placeholder">Nobody</Button>);
    expect(screen.getByRole("button")).toHaveClass("text-placeholder");
    expect(screen.getByRole("button")).not.toHaveClass("text-foreground");
  });

  it("keeps the type it is given, and sets none on other variants", () => {
    render(
      <>
        <Button variant="inline" type="submit">a</Button>
        <Button>b</Button>
      </>,
    );
    expect(screen.getByRole("button", { name: "a" })).toHaveAttribute("type", "submit");
    expect(screen.getByRole("button", { name: "b" })).not.toHaveAttribute("type");
  });
});

describe("Button pressed", () => {
  const LOOK = ["border-primary", "bg-primary/10", "text-accent-text", "hover:bg-primary/10", "forced-colors:forced-color-adjust-none", "forced-colors:bg-[Highlight]", "forced-colors:hover:bg-[Highlight]", "forced-colors:text-[HighlightText]"];
  const button = () => screen.getByRole("button", { name: "Preview" });
  const show = (props: React.ComponentProps<typeof Button>) => render(<Button {...props}>Preview</Button>);

  it.each(["ghost", "secondary", "outline"] as const)("on, says so and looks pressed: %s", (variant) => {
    show({ variant, pressed: true });
    expect(button()).toHaveAttribute("aria-pressed", "true");
    expect(button()).toHaveClass(...LOOK);
    for (const gone of ["hover:bg-hover", "hover:bg-surface-2", "bg-surface", "text-foreground", "border-transparent", "border-border-strong"])
      expect(button()).not.toHaveClass(gone);
  });

  it.each(["ghost", "secondary", "outline"] as const)("off, says so and looks as before, with a border for its size: %s", (variant) => {
    show({ variant, pressed: false });
    expect(button()).toHaveAttribute("aria-pressed", "false");
    expect(button()).toHaveClass("border", variant === "ghost" ? "border-transparent" : "border-border-strong");
    for (const look of LOOK) expect(button()).not.toHaveClass(look);
    expect(button()).not.toHaveAttribute("pressed");
  });

  it("not given, is no switch and gets nothing: a ghost has no border", () => {
    show({ variant: "ghost" });
    expect(button()).not.toHaveAttribute("aria-pressed");
    expect(button()).not.toHaveClass("border");
  });

  it("leaves the look to the option: an aria-pressed of the client's own, such as the chart's legend, changes nothing", () => {
    show({ variant: "ghost", "aria-pressed": true });
    expect(button()).toHaveAttribute("aria-pressed", "true");
    expect(button().className).not.toMatch(/aria-pressed|primary|accent/);
    expect(button()).not.toHaveClass("border");
  });

  it("says what it shows when the client writes aria-pressed beside it", () => {
    show({ variant: "ghost", pressed: false, "aria-pressed": true });
    expect(button()).toHaveAttribute("aria-pressed", "false");
  });

  it.each(["primary", "destructive", "inline"] as const)("says it and shows nothing on %s", (variant) => {
    show({ variant, pressed: true });
    expect(button()).toHaveAttribute("aria-pressed", "true");
    for (const look of LOOK) expect(button()).not.toHaveClass(look);
  });

  it("keeps its square with an icon only, at every size", () => {
    show({ variant: "ghost", size: "xs", iconOnly: true, pressed: true });
    expect(button()).toHaveClass("control-xs", "aspect-square", "px-0", "border");
  });

  it("stays pressed while loading, takes no press, and keeps the pressed look when disabled", () => {
    const { rerender } = render(<Button variant="ghost" pressed loading>Preview</Button>);
    expect(button()).toHaveAttribute("aria-pressed", "true");
    expect(button()).toHaveAttribute("aria-disabled", "true");
    expect(button()).toHaveClass(...LOOK);
    rerender(<Button variant="ghost" pressed disabled>Preview</Button>);
    expect(button()).toBeDisabled();
    expect(button()).toHaveClass("disabled:opacity-50", ...LOOK);
  });

  it("changes with the owner, on the same element, which keeps the focus", () => {
    const { rerender } = render(<Button variant="ghost" pressed={false}>Preview</Button>);
    const first = button();
    first.focus();
    rerender(<Button variant="ghost" pressed>Preview</Button>);
    expect(button()).toBe(first);
    expect(first).toHaveFocus();
    expect(first).toHaveAttribute("aria-pressed", "true");
  });

  it("inside a trigger with asChild, says both that it is pressed and that its menu is open", () => {
    render(
      <DropdownMenu open>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" pressed>Preview</Button>
        </DropdownMenuTrigger>
      </DropdownMenu>,
    );
    const trigger = screen.getByText("Preview").closest("button")!;
    expect(trigger).toHaveAttribute("aria-pressed", "true");
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveClass(...LOOK);
  });

  it("goes to a button given by asChild", () => {
    render(
      <Button asChild variant="ghost" pressed>
        <button type="button">Preview</button>
      </Button>,
    );
    expect(button()).toHaveAttribute("aria-pressed", "true");
    expect(button()).toHaveClass(...LOOK);
  });

  const RouterLink = ({ to, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) => <a href={to} {...props} />;
  it.each([
    ["a link", <a key="a" href="#x">Preview</a>],
    ["a router's link", <RouterLink key="to" to="#x">Preview</RouterLink>],
    ["a link component with href", React.createElement((p: React.AnchorHTMLAttributes<HTMLAnchorElement>) => <a {...p} />, { href: "#x" }, "Preview")],
    ["a link with no address yet", <a key="none" tabIndex={0} role="link">Preview</a>],
  ])("does nothing on %s", (_, child) => {
    render(
      <Button asChild variant="ghost" pressed>
        {child}
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Preview" });
    expect(link).not.toHaveAttribute("aria-pressed");
    expect(link).not.toHaveClass("border");
    expect(link).not.toHaveClass("bg-primary/10");
  });

  it("is in the server's page as it is in the browser", () => {
    const html = renderToString(<Button variant="ghost" pressed={false}>Preview</Button>);
    expect(html).toContain('aria-pressed="false"');
  });
});
