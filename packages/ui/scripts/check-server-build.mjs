// Loads and draws the built packages as an app with server components does: React's server version, a file that says
// "use client" replaced by references, and React's own renderer for server components. Run it after the build:
//   pnpm -C packages/ui server-build
// Vite and our unit tests ignore "use client", so nothing else sees a file that has lost it, or never had it (#718).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import * as nodeModule from "node:module";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const PACKAGES = join(dirname(fileURLToPath(import.meta.url)), "../..");
// Read from the folder, so that a new package is asked without anybody adding it here. `ui` first: the plug-ins load it.
const NAMES = readdirSync(PACKAGES).filter((name) => existsSync(join(PACKAGES, name, "package.json"))).sort().reverse();

if (!nodeModule.registerHooks) throw new Error("This check needs Node 22.15 or newer.");
if (!process.execArgv.includes("--conditions=react-server")) throw new Error("Run it with --conditions=react-server.");
const ui = nodeModule.createRequire(join(PACKAGES, "ui/package.json"));
const at = (name) => pathToFileURL(ui.resolve(name)).href;

/** What a full React has, asked of a Node without the server condition. A bundler gives `undefined` for a name that the
 *  server's React lacks, where Node refuses to link: so each name is exported, with or without a value. */
const [react, reactDom] = JSON.parse(
  execFileSync(process.execPath, ["-p", "JSON.stringify([Object.keys(require('react')), Object.keys(require('react-dom'))])"], { cwd: join(PACKAGES, "ui"), env: { ...process.env, NODE_OPTIONS: "" }, encoding: "utf8" }),
);
const facades = {
  "react-facade:react": { real: ui.resolve("react"), names: react },
  "react-facade:react-dom": { real: ui.resolve("react-dom"), names: reactDom },
};

const parsed = (source) => ts.createSourceFile("file.js", source, ts.ScriptTarget.Latest, false, ts.ScriptKind.JS);
const saysUseClient = (file) => {
  const first = file.statements[0];
  return !!first && ts.isExpressionStatement(first) && ts.isStringLiteral(first.expression) && first.expression.text === "use client";
};

function exportNames(file, url) {
  const names = [];
  for (const statement of file.statements) {
    if (ts.isExportAssignment(statement)) names.push("default");
    else if (ts.isExportDeclaration(statement)) {
      if (!statement.exportClause || !ts.isNamedExports(statement.exportClause)) throw new Error(`${url}: \`export *\` in a "use client" file is not handled.`);
      names.push(...statement.exportClause.elements.map((element) => element.name.text));
    } else if (ts.getCombinedModifierFlags(statement) & ts.ModifierFlags.Export) throw new Error(`${url}: an export of a kind this check does not read.`);
  }
  return names;
}

nodeModule.registerHooks({
  resolve(specifier, context, next) {
    if ([...context.conditions].includes("import") && `react-facade:${specifier}` in facades) return { url: `react-facade:${specifier}`, shortCircuit: true };
    return next(specifier, context);
  },
  load(url, context, next) {
    const facade = facades[url];
    if (facade) {
      const source = `import { createRequire } from "node:module";\nconst real = createRequire(${JSON.stringify(import.meta.url)})(${JSON.stringify(facade.real)});\nexport default real;\n${facade.names.map((name) => `export const ${name} = real.${name};`).join("\n")}`;
      return { format: "module", source, shortCircuit: true };
    }
    if (url.startsWith("file:") && /\.m?js$/.test(url) && [...context.conditions].includes("import")) {
      const source = readFileSync(fileURLToPath(url), "utf8");
      const file = source.includes("use client") && parsed(source);
      if (file && saysUseClient(file)) {
        const reference = (name) => `server.registerClientReference(function () { throw new Error(${JSON.stringify(`${name} runs on the client only.`)}); }, ${JSON.stringify(url)}, ${JSON.stringify(name)})`;
        const lines = exportNames(file, url).map((name) => (name === "default" ? `export default ${reference(name)};` : `export const ${name} = ${reference(name)};`));
        return { format: "module", source: `import server from ${JSON.stringify(at("react-server-dom-turbopack/server.edge"))};\n${lines.join("\n")}`, shortCircuit: true };
      }
    }
    return next(url, context);
  },
});

const faults = [];
const short = (path) => relative(PACKAGES, path);
// A door that loads everything comes last, so that the file at fault is named by its own load.
const door = (path) => path.endsWith("/index.js") && !path.includes("/components/");
const files = (folder) => readdirSync(folder, { recursive: true }).filter((name) => name.endsWith(".js")).map((name) => join(folder, name)).sort((a, b) => door(a) - door(b) || a.localeCompare(b));

// 1. Every "use client" of the source is still the first line of the built file.
for (const name of NAMES) {
  const src = join(PACKAGES, name, "src");
  for (const path of readdirSync(src, { recursive: true }).filter((p) => /\.tsx?$/.test(p) && !/\.(test|samples)\./.test(p))) {
    if (!saysUseClient(parsed(readFileSync(join(src, path), "utf8")))) continue;
    const built = join(PACKAGES, name, "dist", path.replace(/\.tsx?$/, ".js"));
    if (!existsSync(built)) faults.push(`${short(built)}: not built, though its source says "use client".`);
    else if (!saysUseClient(parsed(readFileSync(built, "utf8")))) faults.push(`${short(built)}: the build lost "use client".`);
  }
}

// 2. Loads as a server does: each package's doors, and each component file, one by one. A file in `lib` is loaded by
//    what imports it: no door leads to it. `lint` runs in the checker, never on a page.
const loaded = new Map();
const failed = new Set();
for (const name of NAMES) {
  const dist = join(PACKAGES, name, "dist");
  if (!existsSync(dist)) throw new Error(`${short(dist)} is not there: build the packages first.`);
  for (const path of files(dist)) {
    const inside = relative(dist, path);
    if (name === "ui" && /^(lib|lint)\//.test(inside)) continue;
    try {
      loaded.set(path, await import(pathToFileURL(path).href));
    } catch (error) {
      // The stack's first built file is the one that failed, which may be another than the one asked for.
      const where = /file:\/\/(\S+?\/dist\/\S+?\.js)/.exec(error.stack ?? "")?.[1];
      // Said once for each file that fails, however many others load it.
      const from = where && where !== path ? ` (reached from ${short(path)})` : "";
      if (!failed.has(where ?? path)) faults.push(`${short(where ?? path)}: does not load in a server build${from}: ${error.message.split("\n")[0]}`);
      failed.add(where ?? path);
    }
  }
}

// 3. Draws each component that has no "use client", as a server page would: some call a hook, or give an element a
//    handler, only then. A new one needs a line here with props that draw something; a list of props draws it each way.
const { createElement } = await import("react");
const { default: server } = await import(at("react-server-dom-turbopack/server.edge"));
// The one kind of function that a server page can hand to a handler.
const action = server.registerServerReference(async () => {}, "actions", "action");
const nothing = () => {};
const PROPS = {
  Avatar: { fallback: "IF" },
  AvatarStack: { people: [{ id: "1", name: "Ines Ferrer" }, { id: "2", name: "Jo Park" }], max: 1 },
  Badge: { children: "New" },
  Banner: [{ title: "Saved", children: "All of it." }, { title: "Saved", onClose: action }],
  Button: [{ children: "Save" }, { asChild: true, children: createElement("a", { href: "/" }, "Home") }],
  Card: { children: "a" },
  CardContent: { children: "a" },
  CardDescription: { children: "a" },
  CardFooter: { children: "a" },
  CardHeader: { children: "a" },
  CardTitle: { children: "a" },
  ConfirmDialog: { open: true, onOpenChange: nothing, title: "Remove it?", description: "It goes.", confirmLabel: "Remove", onConfirm: nothing },
  Density: [{ value: "compact", children: "a" }, { value: "compact", asChild: true, children: createElement("div", null, "a") }],
  EmptyState: { title: "Nothing here" },
  Link: [{ href: "/", children: "Home" }, { asChild: true, children: createElement("a", { href: "/" }, "Home") }],
  LoadingBar: {},
  Markdown: { children: "# A\n\n- [x] b\n\n| c |\n| - |\n| d |\n\n```\ne\n```" },
  Progress: { value: 40 },
  Skeleton: {},
  Spinner: {},
  Table: { children: null },
  TableBody: { children: null },
  TableCell: { children: "a" },
  TableHead: { children: "a" },
  TableHeader: { children: null },
  TableRow: { children: null },
  Workload: { percent: 120 },
};
const manifest = new Proxy({}, { get: (_, id) => ({ id, chunks: [], name: String(id).split("#").pop() }) });
const reference = Symbol.for("react.client.reference");
const component = (name, value) => /^[A-Z]/.test(name) && value && value.$$typeof !== reference && !(value.prototype instanceof Error) && (typeof value === "function" || typeof value.$$typeof === "symbol");
const drawn = new Set();
// A hook that waits behind a prop is not met by drawing: a call of one anywhere in the file is enough. Calls are read from
// the parsed file, because the build keeps doc comments, and one that names a hook is no call.
const serverReact = ui("react");
const clientOnly = new Set(react.filter((name) => /^use|^createContext$/.test(name) && !(name in serverReact)));
function hookIn(node) {
  if (ts.isCallExpression(node)) {
    const to = node.expression;
    const name = ts.isPropertyAccessExpression(to) ? to.name.text : ts.isIdentifier(to) ? to.text : "";
    if (clientOnly.has(name)) return name;
  }
  return ts.forEachChild(node, hookIn);
}
for (const [path, exports] of loaded) {
  for (const [name, value] of Object.entries(exports)) {
    if (!component(name, value) || drawn.has(value)) continue;
    drawn.add(value);
    const hook = door(path) ? undefined : hookIn(parsed(readFileSync(path, "utf8")));
    if (hook) faults.push(`${short(path)}: calls ${hook}, which a server page cannot, and has no "use client".`);
    // The editor's own drawings need nothing.
    const ways = PROPS[name] ?? (name.endsWith("Icon") ? {} : undefined);
    if (!ways) {
      faults.push(`${short(path)}: ${name} is drawn by the server, and this check has no props to draw it with. If it uses a hook or gives an element a handler, its file needs "use client"; if not, add props to PROPS.`);
      continue;
    }
    for (const props of [ways].flat()) {
      const errors = [];
      const stream = server.renderToReadableStream(createElement(value, props), manifest, { onError: (error) => void errors.push(error) });
      await new Response(stream).text();
      for (const error of errors) faults.push(`${short(path)}: ${name} cannot be drawn on the server: ${error.message.split("\n")[0]}`);
    }
  }
}

// 4. What a server page may call stays callable: with "use client" in its file, each of these would be a reference.
const { avatarVariants, buttonVariants, capacityTone, cn, initials } = loaded.get(join(PACKAGES, "ui/dist/index.js")) ?? {};
for (const [name, helper] of Object.entries({ avatarVariants, buttonVariants, capacityTone, cn, initials })) {
  if (helper?.$$typeof === reference) faults.push(`ui: ${name} can no longer be called by a server page: its file says "use client".`);
}

if (faults.length) {
  console.error([...new Set(faults)].join("\n"));
  process.exitCode = 1;
} else console.log(`server-build: ${loaded.size} files loaded and ${drawn.size} components drawn as a server does.`);
