import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import * as ui from "../index";
import * as example from "./choose-and-confirm/choose-and-confirm.example";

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

  it("names itself on its outer element, in the example", () => {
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
