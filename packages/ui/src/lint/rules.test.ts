// @vitest-environment node
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";
import config from "./index";

const root = resolve(import.meta.dirname, "../../../..");
const asClient = resolve(root, "apps/catalogue/src/__rules-test__.tsx");
const IMPORTS = `import { Button, Card, CardContent, Dialog, DialogContent, DialogTitle, DropdownMenuItem, DropdownMenuSwitchItem, SegmentedControl, SegmentedControlItem, useToast, ToasterProvider } from "@8gn1/ui";\n`;

/** Only our own rules, so a test reads one thing. */
const ownOnly = config.map((block) => ({
  ...block,
  files: ["**/*.tsx"],
  rules: Object.fromEntries(Object.entries(block.rules ?? {}).filter(([name]) => name.startsWith("8gn1/"))),
}));

async function lint(body: string, options: { cwd?: string; filePath?: string } = {}) {
  const eslint = new ESLint({ cwd: options.cwd ?? root, overrideConfigFile: true, overrideConfig: ownOnly });
  const [result] = await eslint.lintText(IMPORTS + body, { filePath: options.filePath ?? asClient });
  return result!.messages.map((m) => `${m.ruleId}: ${m.message}`);
}
const jsx = (inner: string) => `export const X = () => (${inner});\n`;

describe("8gn1/window-title", () => {
  it("reports a dialog with no title", async () => {
    const messages = await lint(jsx(`<Dialog><DialogContent><p>Sure?</p></DialogContent></Dialog>`));
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain("8gn1/window-title");
    expect(messages[0]).toContain("dialog.md, rule 1");
  });
  it("passes a title, also one nested deeper or shown on a condition", async () => {
    expect(await lint(jsx(`<Dialog><DialogContent><div><DialogTitle>Archive?</DialogTitle></div></DialogContent></Dialog>`))).toEqual([]);
    expect(await lint(jsx(`<Dialog><DialogContent size="lg">{true && <DialogTitle>Record</DialogTitle>}</DialogContent></Dialog>`))).toEqual([]);
  });
});

describe("8gn1/icon-button-name", () => {
  it("reports an icon button with no name", async () => {
    const messages = await lint(jsx(`<Button iconOnly><svg /></Button>`));
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain("button.md, rule 2");
  });
  it("passes a named icon button, and a button with text", async () => {
    expect(await lint(jsx(`<div><Button iconOnly aria-label="Close"><svg /></Button><Button>Save</Button></div>`))).toEqual([]);
  });
  it("passes iconOnly={false}, and a button that only spreads its props", async () => {
    expect(await lint(jsx(`<div><Button iconOnly={false}>Save</Button><Button {...props}>Save</Button></div>`))).toEqual([]);
  });
  it("reports iconOnly={true} with no name", async () => {
    expect(await lint(jsx(`<Button iconOnly={true}><svg /></Button>`))).toHaveLength(1);
  });
});

describe("8gn1/segmented-name", () => {
  it("reports a segmented control with no name", async () => {
    const messages = await lint(jsx(`<SegmentedControl><SegmentedControlItem>List</SegmentedControlItem></SegmentedControl>`));
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain("segmented.md, rule 2");
  });
  it("passes a named one", async () => {
    expect(await lint(jsx(`<SegmentedControl aria-label="View"><SegmentedControlItem>List</SegmentedControlItem></SegmentedControl>`))).toEqual([]);
  });
});

describe("8gn1/no-nested-cards", () => {
  it("reports a card inside a card, also several levels down", async () => {
    const messages = await lint(jsx(`<Card><CardContent><div><Card>Inner</Card></div></CardContent></Card>`));
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain("card.md, rule 6");
  });
  it("passes cards side by side", async () => {
    expect(await lint(jsx(`<div><Card>One</Card><Card>Two</Card></div>`))).toEqual([]);
  });
});

describe("8gn1/menu-item-select", () => {
  it("reports onClick on a menu item", async () => {
    const messages = await lint(jsx(`<DropdownMenuItem onClick={() => {}}>Rename</DropdownMenuItem>`));
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain("dropdown-menu.md, rule 2");
  });
  it("names onCheckedChange on a switch item", async () => {
    const messages = await lint(jsx(`<DropdownMenuSwitchItem checked onClick={() => {}}>Show done</DropdownMenuSwitchItem>`));
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain("Use onCheckedChange, not onClick");
  });
  it("passes onSelect", async () => {
    expect(await lint(jsx(`<DropdownMenuItem onSelect={() => {}}>Rename</DropdownMenuItem>`))).toEqual([]);
  });
});

describe("8gn1/toast-provider", () => {
  const project = (withProvider: boolean) => {
    const dir = mkdtempSync(join(tmpdir(), "8gn1-toast-"));
    mkdirSync(join(dir, "src"));
    writeFileSync(join(dir, "src/app.tsx"), withProvider ? `export const App = () => <ToasterProvider><Page /></ToasterProvider>;` : `export const App = () => <Page />;`);
    return dir;
  };
  const caller = `export function Page() { const toast = useToast(); return <Button onClick={() => toast({ title: "Saved" })}>Save</Button>; }\n`;

  it("reports useToast in a project that renders no ToasterProvider", async () => {
    const dir = project(false);
    const messages = await lint(caller, { cwd: dir, filePath: join(dir, "src/page.tsx") });
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain("toaster.md");
  });
  it("passes when a ToasterProvider is rendered somewhere in the project", async () => {
    const dir = project(true);
    expect(await lint(caller, { cwd: dir, filePath: join(dir, "src/page.tsx") })).toEqual([]);
  });
});

describe("our own rules", () => {
  it("leave components from other packages alone", async () => {
    const eslint = new ESLint({ cwd: root, overrideConfigFile: true, overrideConfig: ownOnly });
    const [result] = await eslint.lintText(`import { Card, Button } from "some-other-kit";\nexport const X = () => (<Card><Card><Button size="icon" /></Card></Card>);\n`, { filePath: asClient });
    expect(result!.messages).toEqual([]);
  });
});

describe("8gn1/plugin-door", () => {
  it("refuses every way into the door for plug-ins, and names Popover instead", async () => {
    for (const line of [`import { keepPlaced } from "@8gn1/ui/plugin";`, `export { area } from "@8gn1/ui/plugin";`, `export * from "@8gn1/ui/plugin";`, `const door = () => import("@8gn1/ui/plugin");`, `import type { Place } from "@8gn1/ui/plugin";`]) {
      const messages = await lint(`${line}\n`);
      expect(messages, line).toHaveLength(1);
      expect(messages[0]).toContain("8gn1/plugin-door");
      expect(messages[0]).toContain("use Popover");
    }
  });
  it("passes the package and its parts", async () => {
    expect(await lint(`import { Popover } from "@8gn1/ui/components/popover";\nexport * from "@8gn1/ui";\n`)).toEqual([]);
  });
});
