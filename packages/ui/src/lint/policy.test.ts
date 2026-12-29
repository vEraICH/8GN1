// @vitest-environment node
import { resolve } from "node:path";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";
import config from "./index";

// The file does not exist. It only needs a path from which "@8gn1/ui" resolves, and the catalogue app is
// the one place in this repository that depends on the package the way a client does.
const root = resolve(import.meta.dirname, "../../../..");
const asClient = resolve(root, "apps/catalogue/src/__policy-test__.tsx");

async function lint(jsx: string, more = "") {
  const eslint = new ESLint({ cwd: root, overrideConfigFile: true, overrideConfig: config.map((block) => ({ ...block, files: ["**/*.tsx"] })) });
  const source = `import { Avatar, Breadcrumb, Breadcrumbs, Button, Card, CardContent, DialogContent, Input, PopoverContent, ShellMain, ShellNav, ShellNavItem, ShellNavSection, ShellSplash, Skeleton, TableCell, TableRow } from "@8gn1/ui";\n${more}\nexport const X = () => (${jsx});\n`;
  const [result] = await eslint.lintText(source, { filePath: asClient });
  return { messages: result!.messages.map((m) => `${m.ruleId}: ${m.message}`), suppressed: result!.suppressedMessages.length };
}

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
