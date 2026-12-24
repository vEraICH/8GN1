import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

// The catalogue as a static site: one page per component, at veraich.github.io/8GN1.
export default defineConfig({
  site: "https://veraich.github.io",
  base: process.env.CATALOGUE_BASE ?? "/8GN1",
  integrations: [react()],
  vite: { plugins: [tailwindcss()], resolve: { dedupe: ["react", "react-dom"] } },
});
