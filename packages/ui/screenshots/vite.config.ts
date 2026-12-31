import { existsSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, searchForWorkspaceRoot, type Plugin } from "vite";

const here = new URL(".", import.meta.url).pathname;
const ourSrc = resolve(here, "../src");

/**
 * Source mode. When SOURCE_UI_SRC points at a copy of the source package's `src` folder, every
 * import of one of our component, lib, token or theme files is answered with the matching source
 * file. Sample files, instruction files and the harness always stay ours. This is how the
 * screenshot match renders "the same samples, drawn by the source's code".
 *
 * The source keeps components flat (`components/button.tsx`); ours are in folders
 * (`components/button/button.tsx`). `toSource` maps one to the other.
 */
const sourceSrc = process.env.SOURCE_UI_SRC ? resolve(process.env.SOURCE_UI_SRC) : null;

function toSource(ourFile: string): string | null {
  if (!sourceSrc) return null;
  const rel = relative(ourSrc, ourFile);
  if (rel.startsWith("..")) return null; // not one of our source files
  if (/\.samples\.tsx$|\.md$|\.test\.tsx?$/.test(rel)) return null; // always ours
  const parts = rel.split(sep);
  const mapped = parts[0] === "components" && parts.length === 3 ? join("components", parts[2]!) : rel;
  return join(sourceSrc, mapped);
}

function sourceMode(): Plugin {
  return {
    name: "8gn1-source-mode",
    enforce: "pre",
    async resolveId(id, importer, options) {
      if (!sourceSrc || !importer) return null;
      const found = await this.resolve(id, importer, { ...options, skipSelf: true });
      if (!found || found.external) return null;
      const [file, query] = found.id.split("?");
      const target = toSource(file!);
      if (!target) return null;
      if (!existsSync(target)) this.error(`Source mode: no file in the source package for ${relative(ourSrc, file!)}`);
      return query ? `${target}?${query}` : target;
    },
  };
}

if (sourceSrc && !existsSync(join(sourceSrc, "styles/theme.css"))) {
  throw new Error("SOURCE_UI_SRC does not point at a copy of the source package's src folder (no styles/theme.css in it).");
}

export default defineConfig({
  root: resolve(here, "harness"),
  plugins: [sourceMode(), react(), tailwindcss()],
  // The harness stylesheet imports our theme by a relative path. Stylesheet imports do not pass
  // through plugins, so in source mode the theme is swapped here.
  resolve: {
    alias: [
      // A block's example imports the package by its name, as a client's code does.
      { find: /^@8gn1\/ui$/, replacement: join(ourSrc, "index.ts") },
      { find: /^@8gn1\/ui\/plugin$/, replacement: join(ourSrc, "plugin.ts") },
      // A plug-in's sample imports its package by name too.
      { find: /^@8gn1\/(plugin-[a-z0-9-]+)$/, replacement: `${resolve(here, "../..")}/$1/src/index.ts` },
      ...(sourceSrc ? [{ find: /^\.\.\/\.\.\/src\/styles\/theme\.css$/, replacement: join(sourceSrc, "styles/theme.css") }] : []),
    ],
  },
  // Scan every component and sample file for dependencies before the first page loads. Without this the server
  // finds the rich Markdown editor's dependencies mid-run and reloads the page, and a screenshot catches a blank page.
  optimizeDeps: { entries: ["index.html", "../../src/components/**/*.tsx", "../../../plugin-*/src/**/*.tsx"] },
  // The two modes must not share a dependency cache: the same package can be reached from two places.
  cacheDir: resolve(here, sourceSrc ? "../node_modules/.vite-source" : "../node_modules/.vite"),
  // The whole workspace is served as usual (fonts live in the root node_modules); a source copy kept
  // somewhere else is added to that.
  server: { port: 4173, strictPort: true, fs: { allow: [searchForWorkspaceRoot(here), ...(sourceSrc ? [sourceSrc] : [])] } },
});
