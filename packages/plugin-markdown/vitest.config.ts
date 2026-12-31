import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const base = {
  plugins: [react()],
  resolve: {
    // Both packages are read from their source, as a client's code imports them: by name.
    alias: [
      { find: /^@8gn1\/ui$/, replacement: new URL("../ui/src/index.ts", import.meta.url).pathname },
      { find: /^@8gn1\/ui\/plugin$/, replacement: new URL("../ui/src/plugin.ts", import.meta.url).pathname },
      { find: /^@8gn1\/plugin-markdown$/, replacement: new URL("./src/index.ts", import.meta.url).pathname },
    ],
    // The plug-in and 8GN1 must share one React.
    dedupe: ["react", "react-dom"],
  },
};
const test = { environment: "jsdom", globals: true, setupFiles: ["./test-setup.ts"] };

/** A project that has not installed the rich engine, as Vite's own build treats an optional package that is missing: a module that throws. */
const noEngine = {
  name: "no-engine",
  enforce: "pre" as const,
  resolveId: (id: string) => (id.startsWith("@milkdown/kit") ? `\0missing:${id}` : undefined),
  load: (id: string) =>
    id.startsWith("\0missing:") ? `export default {}; throw new Error('Could not resolve "${id.slice("\0missing:".length)}" imported by "@8gn1/plugin-markdown".')` : undefined,
};

const withoutEngine = "test/without-engine.test.tsx";

export default defineConfig({
  test: {
    projects: [
      { ...base, test: { ...test, name: "with the engine", include: ["src/**/*.test.{ts,tsx}", "test/**/*.test.{ts,tsx}"], exclude: [withoutEngine] } },
      { ...base, plugins: [react(), noEngine], test: { ...test, name: "without the engine", include: [withoutEngine] } },
    ],
  },
});
