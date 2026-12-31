import { defineConfig } from "tsdown";

export default defineConfig({
  entry: [
    "src/index.ts",
    "src/tokens.ts",
    "src/plugin.ts",
    "src/lib/*.ts",
    "src/lint/*.ts",
    "src/components/*/*.{ts,tsx}",
    "!src/**/*.test.{ts,tsx}",
    "!src/**/*.samples.tsx",
  ],
  format: "esm",
  platform: "neutral",
  unbundle: true,
  dts: true,
  clean: true,
  copy: [{ from: "src/styles/theme.css", to: "dist/styles" }],
});
