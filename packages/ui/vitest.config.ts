import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  // A block's example imports the package by its name, as a client's code does.
  resolve: { alias: [{ find: /^@8gn1\/ui$/, replacement: new URL("./src/index.ts", import.meta.url).pathname }] },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}", "test/**/*.test.{ts,tsx}"],
  },
});
