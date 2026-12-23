import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  root: new URL("./harness", import.meta.url).pathname,
  plugins: [react(), tailwindcss()],
  // Scan every component and sample file for dependencies before the first page loads. Without this the server
  // finds the rich Markdown editor's dependencies mid-run and reloads the page, and a screenshot catches a blank page.
  optimizeDeps: { entries: ["index.html", "../../src/components/**/*.tsx"] },
  server: { port: 4173, strictPort: true },
});
