// @vitest-environment node
import { resolve } from "node:path";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";
import config from "./index";

// The file does not exist. It only needs a path from which "@8gn1/ui" resolves, and the catalogue app is
// the one place in this repository that depends on the package the way a client does.
const root = resolve(import.meta.dirname, "../../../..");
const asClient = resolve(root, "apps/catalogue/src/__policy-test__.tsx");

async function lint(jsx: string, more = "", cwd = root, file = asClient) {
  const eslint = new ESLint({ cwd, overrideConfigFile: true, overrideConfig: config.map((block) => ({ ...block, files: ["**/*.tsx"] })) });
  const source = `import { Avatar, Breadcrumb, Breadcrumbs, Button, Card, CardContent, DialogContent, Input, PopoverContent, ShellMain, ShellNav, ShellNavItem, ShellNavSection, ShellSplash, Skeleton, TableCell, TableRow } from "@8gn1/ui";\n${more}\nexport const X = () => (${jsx});\n`;
  const [result] = await eslint.lintText(source, { filePath: file });
  return { messages: result!.messages.map((m) => `${m.ruleId}: ${m.message}`), suppressed: result!.suppressedMessages.length };
}

/** A client whose theme can be built wherever these tests run, which the old names need. */
const client = resolve(import.meta.dirname, "../../test/client");
const inClient = (jsx: string, more = "") => lint(jsx, more, client, resolve(client, "App.tsx"));

describe("the checker's policy", () => {
  it("passes correct use", async () => {
    const { messages } = await lint(`
      <div className="flex max-w-sm flex-col gap-3 p-4">
        <Button className="mt-2 w-full">Save</Button>
        <Input className="w-64" aria-label="Name" />
        <Card className="max-w-sm"><CardContent className="pt-3.5">Nothing is due.</CardContent></Card>
        <Breadcrumbs className="mt-2"><Breadcrumb current>Projects</Breadcrumb></Breadcrumbs>
        <PopoverContent className="w-56 p-3">Filters</PopoverContent>
        <Skeleton className="h-4 w-2/3 rounded-full" />
        <TableCell className="whitespace-nowrap text-right font-medium text-foreground">6.0</TableCell>
      </div>`);
    expect(messages).toEqual([]);
  });

  it.each([
    ["a string", `<div className="text-sm" />`, "text-sm", `Write "text-small".`],
    ["a variant", `<div className="sm:text-base" />`, "sm:text-base", `Write "sm:text-body".`],
    ["a variant of a part", `<div className="placeholder:text-sm" />`, "placeholder:text-sm", `Write "placeholder:text-small".`],
    ["a line height behind it", `<div className="text-sm/6" />`, "text-sm/6", `Write "text-small/6".`],
    ["cn()", `<div className={cn("p-2", Math.random() > 0.5 && "text-lg")} />`, "text-lg", `Write "text-title".`],
    ["a template", "<div className={`p-2 ${String(1)} text-xs`} />", "text-xs", `Write "text-caption".`],
    ["the mark for important behind it", `<div className="text-sm!" />`, "text-sm!", `Write "text-small!".`],
    ["a size with no step", `<div className="!text-xl" />`, "!text-xl", `Write "!text-title", the nearest step of the ladder.`],
    ["a size of a heading", `<h1 className="text-2xl" />`, "text-2xl", `Write "text-heading".`],
    ["the second grey", `<TableCell className="text-foreground-2">A</TableCell>`, "text-foreground-2", `Write "role-default", or "role-subtle" for supporting text.`],
    ["the second grey under the pointer", `<a className="hover:text-foreground-2" />`, "hover:text-foreground-2", `Write "hover:text-foreground", or "hover:text-muted" for supporting text.`],
    ["the second grey with the mark for important", `<div className="!text-foreground-2" />`, "!text-foreground-2", `Write "!text-foreground", or "!text-muted" for supporting text.`],
    ["the second grey in a named group", `<div className="group-hover/row:text-foreground-2" />`, "group-hover/row:text-foreground-2", `Write "group-hover/row:text-foreground", or`],
    ["the second grey in a part inside", `<div className="[&>p]:text-foreground-2" />`, "[&>p]:text-foreground-2", `Write "[&>p]:text-foreground", or "[&>p]:text-muted" for supporting text.`],
    ["the second grey, half seen through", `<div className="text-foreground-2/70" />`, "text-foreground-2/70", `Write "text-foreground/70", or "text-muted/70" for supporting text.`],
    ["the second grey as a fill", `<div className="hover:bg-foreground-2" />`, "hover:bg-foreground-2", `Write "hover:bg-muted".`],
    ["the second grey as an edge", `<div className="border-b-foreground-2" />`, "border-b-foreground-2", `Write "border-b-muted".`],
    ["the small shadow", `<div className="shadow-raised" />`, "shadow-raised", `a border, "border border-border", and no shadow.`],
    ["never-compact", `<div className="never-compact" />`, "never-compact", `Put <Density value="comfortable"> around the part.`],
  ])("says what to write in place of an old name, in %s", async (_, jsx, old, instead) => {
    const { messages } = await inClient(jsx, `import { cn } from "@8gn1/ui";`);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain(`"${old}" left the theme in 0.2.0`);
    expect(messages[0]).toContain(instead);
    expect(messages[0]).toContain("Rules for each component:");
  });

  it("says nothing of an old name in plain words, and gives an unknown name no new one", async () => {
    expect((await inClient(`<p>Write text-base, or shadow-raised.</p>`)).messages).toEqual([]);
    const { messages } = await inClient(`<div className="text-smal" />`);
    expect(messages).toHaveLength(1);
    expect(messages[0]).not.toContain("left the theme");
  });

  it("reports a restyled Button and points at its variants", async () => {
    const { messages } = await lint(`<Button className="bg-danger">Delete</Button>`);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain("8gn1/no-restyle");
    expect(messages[0]).toContain("<Button> owns its color");
    expect(messages[0]).toMatch(/variant/);
  });

  it("cites the instruction file and rule for a component with a contract", async () => {
    const { messages } = await lint(`<Card className="p-6">Padded</Card>`);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain("card.md, rule 6");
  });

  it("holds a plug-in's component to the same: it takes layout and nothing else", async () => {
    const plugIn = (jsx: string) => lint(jsx, `import { Markdown } from "@8gn1/plugin-markdown";`);
    expect((await plugIn(`<Markdown className="mt-2">Text</Markdown>`)).messages).toEqual([]);
    const { messages } = await plugIn(`<Markdown className="text-danger">Text</Markdown>`);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain("8gn1/no-restyle");
    expect(messages[0]).toContain("<Markdown>");
    expect(messages[0]).toContain("node_modules/@8gn1/<plug-in>/dist/<name>/<name>.md"); // its rules are not among this package's
  });

  it("lets a preview make a ShellSplash shorter", async () => {
    const { messages } = await lint(`<ShellSplash logoSrc="/logo.svg" label="Harbour" className="min-h-64" />`);
    expect(messages).toHaveLength(0);
  });

  it.each(["p-0", "px-0", "py-0", "pt-4", "pb-0"])("lets the page inside a Shell set its padding: %s", async (padding) => {
    const { messages } = await lint(`<ShellMain className="${padding}">Map</ShellMain>`);
    expect(messages).toEqual([]);
  });

  it.each([
    ["a width on a ShellNav", `<ShellNav label="Main" className="w-80" />`, "shell.md, rule 10"],
    ["a height on a ShellMain", `<ShellMain className="h-96">Page</ShellMain>`, "shell.md, rule 10"],
  ])("cites the shell's rule for %s", async (_name, jsx, cited) => {
    const { messages } = await lint(jsx);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain(cited);
  });

  it.each([
    ["a colour on a section", `<ShellNavSection label="Projects" className="bg-danger" />`],
    ["a colour on a place", `<ShellNavItem href="/a" className="bg-danger">Alarms</ShellNavItem>`],
    ["a height on a Button", `<Button className="h-12">Tall</Button>`],
    ["a height on an Input", `<Input className="h-12" aria-label="Tall" />`],
    ["a height on a trail", `<Breadcrumbs className="h-12"><Breadcrumb current>Projects</Breadcrumb></Breadcrumbs>`],
    ["a width on a name in a trail", `<Breadcrumb className="max-w-none">Projects</Breadcrumb>`],
    ["a height on a dialog", `<DialogContent className="h-96">Tall</DialogContent>`],
    ["a size on an Avatar", `<Avatar fallback="RS" className="w-10" />`],
    ["padding on a table cell", `<TableCell className="p-6">Padded</TableCell>`],
    ["a height on a table row", `<TableRow className="h-20"><TableCell>Tall</TableCell></TableRow>`],
    ["a fixed height on a ShellSplash", `<ShellSplash logoSrc="/logo.svg" label="Harbour" className="h-96" />`],
    ["a colour on a Skeleton", `<Skeleton className="h-4 w-20 bg-primary" />`],
    ["an inline style", `<Button style={{ background: "red" }}>Red</Button>`],
    ["an off-scale value", `<p className="p-[13px]">Odd</p>`],
  ])("reports %s", async (_name, jsx) => {
    const { messages } = await lint(jsx);
    expect(messages.length).toBeGreaterThan(0);
  });

  // table.md, rule 3: the colour and the weight of a cell's words come from its text role.
  it("says that a table cell takes a text role", async () => {
    const { messages } = await lint(`<TableCell className="p-6">Padded</TableCell>`);
    expect(messages).toEqual([expect.stringContaining("a text role (role-default, role-subtle or role-strong)")]);
  });

  // dialog.md, rule 6: `size` is the only way to choose a width.
  it.each(["w-80", "max-w-none", "min-w-96"])("reports a width on a dialog: %s", async (width) => {
    const { messages } = await lint(`<DialogContent className="${width}">Wide</DialogContent>`);
    expect(messages.filter((m) => m.includes("do not set a height or a width"))).toHaveLength(1);
  });

  it("lets one line through the marked door, and counts it", async () => {
    const { messages, suppressed } = await lint(`
      <div>
        {/* eslint-disable-next-line 8gn1/no-restyle -- the campaign banner uses the brand's own red */}
        <Button className="bg-danger">Through the door</Button>
      </div>`);
    expect(messages).toEqual([]);
    expect(suppressed).toBe(1);
  });
});
