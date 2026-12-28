import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The catalogue as one page with relative paths, for a private preview that can show only a single page.
// The real site is built by Astro: see astro.config.mjs.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  resolve: {
    dedupe: ["react", "react-dom"],
    // A block's example imports the package by its name, as a client's code does. Here that is the source.
    alias: [{ find: /^@8gn1\/ui$/, replacement: new URL("../../packages/ui/src/index.ts", import.meta.url).pathname }, { find: /^@8gn1\/(plugin-[a-z0-9-]+)$/, replacement: `${new URL("../../packages", import.meta.url).pathname}/$1/src/index.ts` }],
  },
  build: { outDir: "dist-single" },
});
