import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts", "src/components/*/*.tsx", "!src/**/*.test.tsx", "!src/**/*.samples.tsx"],
  format: "esm",
  platform: "neutral",
  unbundle: true,
  dts: true,
  clean: true,
  copy: [{ from: "src/styles/theme.css", to: "dist/styles" }],
});
