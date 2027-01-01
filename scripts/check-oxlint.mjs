#!/usr/bin/env node
// The checker's oxlint door, tried with the packed package and planted faults of every rule
// (docs/decisions/0004-checker.md, "A second door"). Build packages/ui first.
//
//   node scripts/check-oxlint.mjs                 In `Check`. No network: oxlint and what the package needs come from
//                                                 this repository, and every report is compared with the ESLint door's.
//   node scripts/check-oxlint.mjs --new-project   The client's way, weekly: a new project from the newest Vite template,
//                                                 the newest oxlint, the one line and `npm run lint`. Needs the network.
//
// A line of a fixture names what must be reported on it, as `!rule`. Nothing else may be reported.

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ui = join(root, "packages/ui");
const newProject = process.argv.includes("--new-project");

const LINE = `"extends": ["./node_modules/@8gn1/ui/oxlint.json"]`;
const CSS = `@import "tailwindcss";\n@import "@8gn1/ui/styles/theme.css";\n@theme { --color-brandx: #123456; }\n`;

// Correct use, with a colour of the client's own: no report and exit code 0.
const CLEAN = `import { Button, Card, Input } from "@8gn1/ui";
export default function App() {
  return (
    <Card className="max-w-sm">
      <div className="flex gap-3 p-4 bg-brandx text-muted">
        <Input className="w-64" aria-label="Name" />
        <Button className="mt-2">Save</Button>
      </div>
    </Card>
  );
}
`;

const FAULTS = {
  "Faults.tsx": `import { Avatar, Badge, Button, Card, CardContent, Dialog, DialogContent, DropdownMenuItem, Input, SegmentedControl, SegmentedControlItem, TableCell, useToast, cn } from "@8gn1/ui";
import { Markdown } from "@8gn1/plugin-markdown";
import { portal } from "@8gn1/ui/plugin"; // !plugin-door

export function Faults({ extra, on }: { extra: string; on: boolean }) {
  const toast = useToast(); // !toast-provider
  return (
    <div>
      <Button className="bg-danger">a</Button> {/* !no-restyle */}
      <Button className="h-12">b</Button> {/* !no-restyle */}
      <Card className="p-6">c</Card> {/* !no-restyle */}
      <Input className="p-4" aria-label="n" /> {/* !no-restyle */}
      <Avatar fallback="RS" className="w-10" /> {/* !no-restyle */}
      <Badge className="bg-primary">d</Badge> {/* !no-restyle */}
      <TableCell className="p-6">e</TableCell> {/* !no-restyle */}
      <Markdown className="text-danger">f</Markdown> {/* !no-restyle */}
      <div className="bg-red-500 text-[#123456]">g</div> {/* !no-raw-colors !no-arbitrary-values */}
      <p className="p-[13px]">h</p> {/* !no-arbitrary-values */}
      <p style={{ color: "red" }}>i</p> {/* !no-inline-styles */}
      <div className="text-smal bg-brandx text-brandy">j</div> {/* !no-unknown-classes !no-raw-colors */}
      <div className={\`p-2 bg-\${extra}\`}>k</div>
      <Button className={extra.trim()}>k</Button> {/* !require-static-classes */}
      <div className={cn("p-2", on && "text-sm")}>l</div> {/* !no-unknown-classes */}
      <Dialog><DialogContent><p>Sure?</p></DialogContent></Dialog> {/* !window-title */}
      <Button iconOnly><svg /></Button> {/* !icon-button-name */}
      <SegmentedControl><SegmentedControlItem>x</SegmentedControlItem></SegmentedControl> {/* !segmented-name */}
      <Card><CardContent><Card>m</Card></CardContent></Card> {/* !no-nested-cards */}
      <DropdownMenuItem onClick={() => toast({ title: String(portal) })}>n</DropdownMenuItem> {/* !menu-item-select */}
      <p>ข้อความภาษาไทย</p><div className="text-foreground-2">ไทย</div> {/* !no-raw-colors */}
      {/* eslint-disable-next-line 8gn1/no-restyle -- the marked door */}
      <Button className="bg-success">door</Button>
    </div>
  );
}
`,
  "Plain.jsx": `import { Button } from "@8gn1/ui";
export const Plain = () => (
  <div className="text-base"> {/* !no-unknown-classes */}
    <Button iconOnly><svg /></Button> {/* !icon-button-name */}
  </div>
);
`,
  "save.ts": `import { cn } from "@8gn1/ui";
export const look = cn("bg-blue-500 p-[13px]"); // !no-raw-colors !no-arbitrary-values
`,
};

const expected = Object.entries(FAULTS)
  .flatMap(([file, text]) => text.split("\n").flatMap((line, i) => [...line.matchAll(/!([a-z][a-z-]+)/g)].map((m) => `src/${file}:${i + 1} 8gn1/${m[1]}`)))
  .sort();

const work = mkdtempSync(join(tmpdir(), "8gn1-oxlint-"));
const client = join(work, "app");
const remove = () => rmSync(work, { recursive: true, force: true, maxRetries: 5 });
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => (remove(), process.exit(1)));

const run = (command, args, cwd) => execFileSync(command, args, { cwd, stdio: ["ignore", "inherit", "inherit"], timeout: 300_000 });
const write = (file, text) => writeFileSync(join(client, file), text);

/** The package as a client gets it. */
function pack() {
  execFileSync("pnpm", ["pack", "--pack-destination", work], { cwd: ui, stdio: "pipe" });
  return join(work, readdirSync(work).find((name) => name.endsWith(".tgz")));
}

/** A project that holds the packed package, with what it needs linked from this repository. */
function localProject(tarball) {
  const installed = join(client, "node_modules/@8gn1/ui");
  mkdirSync(installed, { recursive: true });
  mkdirSync(join(client, "src"));
  run("tar", ["-xzf", tarball, "-C", installed, "--strip-components=1"], work);
  for (const name of ["@shadcn/lint", "clsx", "tailwind-merge", "tailwindcss", "@typescript-eslint/parser"]) {
    mkdirSync(dirname(join(client, "node_modules", name)), { recursive: true });
    symlinkSync(join(ui, "node_modules", name), join(client, "node_modules", name), "junction");
  }
  write("package.json", `{ "private": true, "type": "module" }\n`);
  write(".oxlintrc.json", `{ ${LINE} }\n`);
  write(".gitignore", "node_modules\n"); // as every template has it: oxlint reads it
}

/** The client's way: the template brings TypeScript, oxlint, its own config and the `lint` script. */
function templateProject(tarball) {
  run("npm", ["create", "--yes", "vite@latest", "app", "--", "--template", "react-ts", "--no-interactive"], work);
  run("npm", ["install"], client);
  run("npm", ["install", tarball, "tailwindcss"], client);
  run("npm", ["install", "--save-dev", "oxlint@latest"], client);
  const config = readFileSync(join(client, ".oxlintrc.json"), "utf8");
  write(".oxlintrc.json", config.replace("{", `{\n  ${LINE},`));
  for (const name of ["typescript", "oxlint"]) console.log(`${name} ${JSON.parse(readFileSync(join(client, "node_modules", name, "package.json"))).version}`);
}

/** Runs the linter in `cwd` and returns its exit code and reports. */
function oxlint(cwd = client) {
  // `npm run lint` always runs at the project's root, so a start from a folder inside it is `npx oxlint`.
  const [command, args] = newProject
    ? cwd === client ? ["npm", ["run", "--silent", "lint", "--", "--format=json"]] : ["npx", ["--no-install", "oxlint", "--format=json"]]
    : [process.execPath, [join(ui, "node_modules/oxlint/bin/oxlint"), "--format=json"]];
  const result = spawnSync(command, args, { cwd, encoding: "utf8", timeout: 300_000, maxBuffer: 1e8 });
  const said = `${result.stdout}${result.stderr}`;
  let diagnostics;
  try {
    diagnostics = JSON.parse(result.stdout.slice(result.stdout.indexOf("{"))).diagnostics;
  } catch {
    assert.fail(`oxlint gave no report to read:\n${said}`);
  }
  // Only ours: the template's own rules are the template's business.
  const reports = diagnostics
    .filter((d) => d.code?.startsWith("8gn1("))
    .map((d) => ({ at: `${relative(client, resolve(cwd, d.filename)).replaceAll("\\", "/")}:${d.labels[0].span.line}`, rule: d.code.replace(/^8gn1\((.*)\)$/, "8gn1/$1"), message: d.message, severity: d.severity }));
  return { status: result.status, reports, said };
}

const where = (reports) => reports.map((r) => `${r.at} ${r.rule}`).sort();
const whole = (reports) => reports.map((r) => `${r.at} ${r.rule} ${r.message}`).sort();

/** What the ESLint door of the same packed package says of the same files. */
async function eslintDoor() {
  const { ESLint } = createRequire(join(ui, "package.json"))("eslint");
  const { default: config } = await import(pathToFileURL(join(client, "node_modules/@8gn1/ui/dist/lint/index.js")));
  const cwd = process.cwd();
  process.chdir(client);
  try {
    const results = await new ESLint({ cwd: client, overrideConfigFile: true, overrideConfig: config }).lintFiles(["src"]);
    return results.flatMap((r) => r.messages.map((m) => ({ at: `${relative(process.cwd(), r.filePath).replaceAll("\\", "/")}:${m.line}`, rule: m.ruleId, message: m.message })));
  } finally {
    process.chdir(cwd);
  }
}

try {
  const tarball = pack();
  mkdirSync(client, { recursive: true });
  if (newProject) templateProject(tarball);
  else localProject(tarball);
  // The instruction files' path in a message is read from the folder the linter starts in.
  write("src/index.css", CSS);
  write("src/App.tsx", CLEAN);

  const clean = oxlint();
  assert.deepEqual(where(clean.reports), [], "correct use is reported");
  assert.equal(clean.status, 0, `a clean project must end with 0:\n${clean.said}`);

  for (const [file, text] of Object.entries(FAULTS)) write(`src/${file}`, text);
  const faulty = oxlint();
  assert.equal(faulty.status, 1, `a project with faults must end with 1:\n${faulty.said}`);
  assert.deepEqual(where(faulty.reports), expected, "the reports are not the planted faults");
  assert.deepEqual(faulty.reports.filter((r) => r.severity !== "error"), [], "a report is not an error");
  // These three show that the settings and the theme travelled: a contract, the note, and the client's own colour.
  for (const words of ["card.md, rule 6", "node_modules/@8gn1/ui/dist/components/<name>/<name>.md", 'Did you mean "text-brandx"?'])
    assert.ok(faulty.reports.some((r) => r.message.includes(words)), `no report says: ${words}`);

  // From a folder inside the project: the same files, the same rules.
  assert.deepEqual(where(oxlint(join(client, "src")).reports), expected, "from src/ the reports differ");

  if (!newProject) {
    // The same words as ESLint. The path of the instruction files is read when the policy is loaded, so it is made equal.
    const plain = (reports) => whole(reports).map((line) => line.replace(/\S*node_modules\/@8gn1\/ui\/dist\/components/g, "DOCS"));
    assert.deepEqual(plain(faulty.reports), plain(await eslintDoor()), "the two doors do not say the same");
  }

  // A client's own setting wins, and the others of ours stay.
  const config = readFileSync(join(client, ".oxlintrc.json"), "utf8");
  write(".oxlintrc.json", config.replace("{", `{ "settings": { "shadcn": { "note": "The client's own note." } },`));
  const noted = oxlint().reports;
  assert.deepEqual(where(noted), expected, "with a setting of the client's own the reports differ");
  assert.ok(noted.some((r) => r.message.includes("The client's own note.")), "the client's own setting does not win");

  // The client's own rules stay theirs: one of ours switched off is off, and the others are not.
  const off = `"8gn1/no-restyle": "off"`;
  write(".oxlintrc.json", config.includes('"rules": {') ? config.replace('"rules": {', `"rules": {\n    ${off},`) : config.replace("{", `{ "rules": { ${off} },`));
  assert.deepEqual(where(oxlint().reports), expected.filter((line) => !line.endsWith("8gn1/no-restyle")), "switching one rule off did not switch off that one");

  console.log(`oxlint door: ${expected.length} planted faults reported, correct use passed.`);
} finally {
  remove();
}
