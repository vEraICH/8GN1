import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// A static site with relative paths, so it can be served from any folder.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  resolve: { dedupe: ["react", "react-dom"] },
  server: { port: 4174 },
  // Not 4173, the default: the screenshot server in packages/ui uses 4173, and a preview left
  // running there would be photographed in its place.
  preview: { port: 4175, strictPort: true },
});
