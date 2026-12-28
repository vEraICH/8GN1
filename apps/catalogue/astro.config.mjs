import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

// The catalogue as a static site: one page per component, at veraich.github.io/8GN1.
export default defineConfig({
  site: "https://veraich.github.io",
  base: process.env.CATALOGUE_BASE ?? "/8GN1",
  integrations: [react()],
  vite: { plugins: [tailwindcss()], resolve: {
    dedupe: ["react", "react-dom"],
    // A block's example imports the package by its name, as a client's code does. Here that is the source.
    alias: [{ find: /^@8gn1\/ui$/, replacement: new URL("../../packages/ui/src/index.ts", import.meta.url).pathname }, { find: /^@8gn1\/(plugin-[a-z0-9-]+)$/, replacement: `${new URL("../../packages", import.meta.url).pathname}/$1/src/index.ts` }],
  } },
});
