import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  root: new URL("./harness", import.meta.url).pathname,
  plugins: [react()],
  server: { port: 4173, strictPort: true },
});
