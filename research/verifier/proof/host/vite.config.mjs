import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, searchForWorkspaceRoot } from "vite";

// Lies in packages/ui/proof-host of the tree whose components are drawn: serve.sh puts it there.
const here = new URL(".", import.meta.url).pathname;
export default defineConfig({
  root: here,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      { find: /^@8gn1\/ui$/, replacement: resolve(here, "../src/index.ts") },
      { find: /^@8gn1\/(plugin-[a-z0-9-]+)$/, replacement: `${resolve(here, "../..")}/$1/src/index.ts` },
    ],
  },
  cacheDir: resolve(here, "../node_modules/.vite-proof"),
  server: { strictPort: true, fs: { allow: [searchForWorkspaceRoot(here)] } },
});
