#!/usr/bin/env node
// Writes the "Options" section of each component's instructions file from the
// component's own types, so the documented options cannot drift from the code.
//
//   node scripts/gen-options.mjs            rewrite every <name>.md that has the markers
//   node scripts/gen-options.mjs --check    fail if any file is out of date
//   node scripts/gen-options.mjs button     only the named components
//
// It covers @8gn1/ui and every plug-in beside it (packages/plugin-*), found by its folder.
//
// In <name>.md the section sits between these two lines:
//   <!-- options:start -->
//   <!-- options:end -->

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const START = "<!-- options:start -->";
const END = "<!-- options:end -->";

const args = process.argv.slice(2);
const check = args.includes("--check");
const only = args.filter((a) => !a.startsWith("--"));

// Where components live: one folder for each, with <name>.tsx and <name>.md in it. Each package is read with its own settings.
const packages = [
  { home: root, folder: join(root, "src/components") },
  ...readdirSync(join(root, ".."))
    .filter((name) => name.startsWith("plugin-") && existsSync(join(root, "..", name, "src")))
    .sort()
    .map((name) => ({ home: join(root, "..", name), folder: join(root, "..", name, "src") })),
];

/** The components of one package, and the types behind them. */
function read({ home, folder }) {
  const names = readdirSync(folder, { withFileTypes: true })
    .filter((d) => d.isDirectory() && (only.length === 0 || only.includes(d.name)))
    .map((d) => d.name)
    .filter((n) => existsSync(join(folder, n, `${n}.md`)) && existsSync(join(folder, n, `${n}.tsx`)));
  const parsed = ts.parseJsonConfigFileContent(ts.readConfigFile(join(home, "tsconfig.json"), ts.sys.readFile).config, ts.sys, home);
  const program = ts.createProgram(names.map((n) => join(folder, n, `${n}.tsx`)), { ...parsed.options, noEmit: true });
  return { names, folder, program, checker: program.getTypeChecker() };
}

const inPackage = (decl) => !decl.getSourceFile().fileName.includes("/node_modules/");
// Many components wrap a Radix primitive and pass its options straight through. Those options are
// part of what an agent can set, so they are listed too. Plain HTML attributes are not.
const fromPrimitive = (decl) => decl.getSourceFile().fileName.includes("/node_modules/@radix-ui/");
const listed = (decl) => inPackage(decl) || fromPrimitive(decl);
const cell = (s) => s.replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();

/** Defaults written in the file: `defaultVariants: { size: "md" }` and `{ asChild = false }`. */
function defaultsIn(source) {
  const found = new Map();
  const visit = (node) => {
    if (ts.isPropertyAssignment(node) && node.name.getText(source) === "defaultVariants" && ts.isObjectLiteralExpression(node.initializer)) {
      for (const p of node.initializer.properties) if (ts.isPropertyAssignment(p)) found.set(p.name.getText(source), p.initializer.getText(source));
    }
    if (ts.isBindingElement(node) && node.initializer && ts.isIdentifier(node.name) && ts.isObjectBindingPattern(node.parent)) {
      const key = (node.propertyName ?? node.name).getText(source);
      if (!found.has(key)) found.set(key, node.initializer.getText(source));
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  // A default written as a named constant (`openDelay = HOVER_CARD_OPEN_MS`) is shown as its value.
  const constants = new Map();
  for (const st of source.statements) {
    if (!ts.isVariableStatement(st)) continue;
    for (const d of st.declarationList.declarations) {
      if (ts.isIdentifier(d.name) && d.initializer && (ts.isNumericLiteral(d.initializer) || ts.isStringLiteral(d.initializer))) constants.set(d.name.text, d.initializer.getText(source));
    }
  }
  for (const [key, value] of found) if (constants.has(value)) found.set(key, constants.get(value));
  return found;
}

function optionsFor(name, { folder, program, checker }) {
  const source = program.getSourceFile(join(folder, name, `${name}.tsx`));
  const moduleSymbol = checker.getSymbolAtLocation(source);
  if (!moduleSymbol) return "This file exports nothing.\n";
  const defaults = defaultsIn(source);
  const out = [];
  for (const exported of checker.getExportsOfModule(moduleSymbol)) {
    if (!/^[A-Z]/.test(exported.name)) continue;
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    if (!(symbol.flags & (ts.SymbolFlags.Variable | ts.SymbolFlags.Function))) continue;
    const type = checker.getTypeOfSymbolAtLocation(symbol, source);
    const signature = type.getCallSignatures()[0];
    if (!signature) continue;
    const param = signature.getParameters()[0];
    const rows = [];
    if (param) {
      const props = checker.getTypeOfSymbolAtLocation(param, source);
      // The checker's own order changes with which other files are in the program, so the rows are
      // put in a fixed order: the component's own options first, as written in its file, then the
      // options passed through from its primitive, by name.
      const rank = (prop) => {
        const own = (prop.getDeclarations() ?? []).find(inPackage);
        return own ? [0, own.getSourceFile().fileName, own.getStart(), prop.name] : [1, "", 0, prop.name];
      };
      const ordered = [...checker.getPropertiesOfType(props)].sort((p, q) => {
        const a = rank(p), b = rank(q);
        for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
        return 0;
      });
      for (const prop of ordered) {
        const decls = prop.getDeclarations() ?? [];
        if (decls.length === 0 || !decls.some(listed)) continue;
        // Prefer the type as it is written in the code (`React.ReactNode`), which reads better than
        // what it expands to. Variants have no written type, so those are read from the checker.
        const written = decls.find((d) => listed(d) && (ts.isPropertySignature(d) || ts.isPropertyDeclaration(d)) && d.type)?.type;
        const propType = checker.getNonNullableType(checker.getTypeOfSymbolAtLocation(prop, source));
        const resolved = checker.typeToString(propType, undefined, ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseSingleQuotesForStringLiteralType);
        const asWritten = written?.getText().replace(/\s*\|\s*null\b/g, "").replace(/\s*\|\s*undefined\b/g, "").replace(/"/g, "'");
        // A bare type name such as `Side` says nothing to a reader: show its values when they are short.
        const values = asWritten && !(/^[A-Z]\w*$/.test(asWritten) && resolved.length <= 80) ? asWritten : resolved;
        const required = !(prop.flags & ts.SymbolFlags.Optional);
        const note = ts.displayPartsToString(prop.getDocumentationComment(checker));
        // An option that a shared file declares may have its default there too.
        const shared = decls.find(inPackage)?.getSourceFile();
        const dflt = defaults.get(prop.name) ?? (shared && shared !== source ? defaultsIn(shared).get(prop.name) : undefined);
        rows.push(`| \`${prop.name}\`${required ? " (required)" : ""} | \`${cell(values)}\` | ${dflt ? `\`${cell(dflt)}\`` : ""} | ${cell(note)} |`);
      }
    }
    out.push(`### ${exported.name}\n`);
    if (rows.length === 0) out.push("No options of its own. It accepts the attributes of the element it renders.\n");
    else out.push("| Option | Values | Default | Notes |\n| --- | --- | --- | --- |\n" + rows.join("\n") + "\n");
  }
  return out.length ? out.join("\n") : "This file exports no components.\n";
}

let stale = 0;
let seen = 0;
for (const place of packages) {
  const found = read(place);
  for (const name of found.names) {
    seen++;
    const mdPath = join(place.folder, name, `${name}.md`);
    const md = readFileSync(mdPath, "utf8");
    const a = md.indexOf(START);
    const b = md.indexOf(END);
    if (a < 0 || b < a) {
      console.error(`${name}.md: missing the options markers`);
      stale++;
      continue;
    }
    const next = md.slice(0, a + START.length) + "\n\n" + optionsFor(name, found) + "\n" + md.slice(b);
    if (next !== md) {
      if (check) {
        console.error(`${name}.md: options section is out of date. Run: pnpm options`);
        stale++;
      } else {
        writeFileSync(mdPath, next);
        console.log(`${name}.md: updated`);
      }
    }
  }
}
if (stale) process.exit(1);
console.log(`options: ${seen} file${seen === 1 ? "" : "s"} ${check ? "up to date" : "checked"}.`);
