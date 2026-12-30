import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import * as ui from "../index";
import * as example from "./choose-and-confirm/choose-and-confirm.example";
import * as settings from "./screen-settings/screen-settings.example";

const here = __dirname;
const names = readdirSync(here).filter((name) => statSync(join(here, name)).isDirectory());
const read = (name: string, end: string) => readFileSync(join(here, name, name + end), "utf8");
const index = readFileSync(join(here, "index.md"), "utf8");

interface Part {
  part: string;
  role: string;
  count: string;
  inside?: Part[];
}
const all = (parts: Part[]): Part[] => parts.flatMap((p) => [p, ...all(p.inside ?? [])]);

describe("every block", () => {
  it("is a folder with a recipe, an example and its composition", () => {
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) for (const end of [".md", ".example.tsx", ".composition.json"]) expect(existsSync(join(here, name, name + end)), name + end).toBe(true);
  });

  it("is listed in the blocks index, and the index lists nothing else", () => {
    const listed = [...index.matchAll(/\]\(([a-z-]+)\/\1\.md\)/g)].map((m) => m[1]!);
    expect(listed.sort()).toEqual([...names].sort());
  });

  // If a block needs more than the package, a component is missing.
  it("has an example that imports the package and React, and nothing else", () => {
    for (const name of names) {
      const from = [...read(name, ".example.tsx").matchAll(/from\s+"([^"]+)"/g)].map((m) => m[1]);
      expect(from.length, name).toBeGreaterThan(0);
      for (const source of from) expect(["react", "@8gn1/ui"], `${name}: ${source}`).toContain(source);
    }
  });

  it("names itself in the example, on its outer element or on the button that opens it", () => {
    for (const name of names) expect(read(name, ".example.tsx")).toContain(`data-8gn1-block="${name}"`);
  });

  it("is composed only of parts the package exports, each with a role and a count", () => {
    for (const name of names) {
      const data = JSON.parse(read(name, ".composition.json")) as { block: string; parts: Part[] };
      expect(data.block).toBe(name);
      for (const part of all(data.parts)) {
        expect(ui, `${name}: ${part.part}`).toHaveProperty(part.part);
        expect(part.role, part.part).toBeTruthy();
        expect(part.count, part.part).toMatch(/^(one|optional|\d+ to \d+|one or more)$/);
      }
    }
  });

  it("marks every rule as checked or promised", () => {
    for (const name of names) {
      const rules = read(name, ".md").split("## What must hold")[1]!.split("\n## ")[0]!;
      const numbered = [...rules.matchAll(/^\d+\. (.*)$/gm)].map((m) => m[1]!);
      expect(numbered.length, name).toBeGreaterThan(0);
      for (const rule of numbered) expect(rule, name).toMatch(/^\*\*(checked|promised)\*\* /);
    }
  });
});

describe("choose and confirm, the example", () => {
  it("starts with nothing chosen and a button that cannot be pressed", () => {
    render(example.nothingChosen());
    for (const radio of screen.getAllByRole("radio")) expect(radio).not.toBeChecked();
    expect(screen.getByRole("button", { name: "Choose one first" })).toBeDisabled();
  });

  it("shows a recommendation without choosing it", () => {
    render(example.nothingChosen());
    expect(screen.getByText("Recommended")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Ship it this week/ })).not.toBeChecked();
  });

  it("chooses on a tap, and the button then says what it will do", () => {
    render(example.nothingChosen());
    fireEvent.click(screen.getByRole("radio", { name: "Wait for the review" }));
    expect(screen.getByRole("button", { name: "Confirm: Wait for the review" })).toBeEnabled();
  });

  it("has one radio group, two to six choices and one primary button after them", () => {
    const { container } = render(example.chosen());
    const block = container.querySelector('[data-8gn1-block="choose-and-confirm"]')!;
    expect(block.querySelectorAll("[data-8gn1-radio-group]")).toHaveLength(1);
    const radios = block.querySelectorAll("[data-8gn1-radio]");
    expect(radios.length).toBeGreaterThanOrEqual(2);
    expect(radios.length).toBeLessThanOrEqual(6);
    const buttons = block.querySelectorAll('[data-8gn1-button="variant=primary"]');
    expect(buttons).toHaveLength(1);
    expect(block.querySelector("[data-8gn1-radio-group]")!.compareDocumentPosition(buttons[0]!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe("a screen's settings, the example", () => {
  const gear = () => screen.getByRole("button", { name: "Board settings" });
  const openIt = async () => {
    fireEvent.click(gear());
    return screen.findByRole("menu", { name: "Board settings" });
  };
  const entries = () => [...screen.getByRole("menu").querySelectorAll<HTMLElement>('[role^="menuitem"]')];

  it("is one gear that carries the block's name, and nothing is open at first", () => {
    const { container } = render(settings.closed());
    expect(container.querySelectorAll('[data-8gn1-block="screen-settings"]')).toHaveLength(1);
    expect(gear()).toHaveAttribute("data-8gn1-block", "screen-settings");
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("has what is on or off, then one of several under its heading, then what opens something larger", async () => {
    render(settings.closed());
    const menu = await openIt();
    expect(entries().map((entry) => entry.getAttribute("role"))).toEqual(["menuitemcheckbox", "menuitemcheckbox", "menuitemcheckbox", "menuitemradio", "menuitemradio", "menuitem"]);
    expect(screen.getByRole("group", { name: "Group by" })).toBeInTheDocument();
    expect(menu.querySelectorAll("button")).toHaveLength(0);
    // Every entry says on a second line what it does, as the menu's own rule asks: all, or none.
    for (const entry of entries()) expect(entry).toHaveAccessibleDescription(/.+/);
  });

  it("applies a setting at once and stays open", async () => {
    render(settings.closed());
    await openIt();
    const finished = screen.getByRole("menuitemcheckbox", { name: "Finished work" });
    expect(finished).not.toBeChecked();
    fireEvent.click(finished);
    expect(finished).toBeChecked();
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it("closes on a choice of several, and keeps the choice", async () => {
    render(settings.closed());
    await openIt();
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Project" }));
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await openIt();
    expect(screen.getByRole("menuitemradio", { name: "Project" })).toBeChecked();
    expect(screen.getByRole("menuitemradio", { name: "Person" })).not.toBeChecked();
  });

  it("opens the larger thing beside the menu, which has closed, and gives the focus back to the gear", async () => {
    render(settings.closed());
    gear().focus();
    await openIt();
    fireEvent.click(screen.getByRole("menuitem", { name: "Choose columns" }));
    const dialog = await screen.findByRole("dialog", { name: "Choose columns" });
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    fireEvent.click(screen.getByRole("switch", { name: "Waiting" }));
    expect(screen.getByRole("switch", { name: "Waiting" })).not.toBeChecked();
    expect(dialog).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(gear()).toHaveFocus());
  });
});
