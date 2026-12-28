import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts", "src/*/*.{ts,tsx}", "!src/**/*.test.{ts,tsx}", "!src/**/*.samples.tsx"],
  format: "esm",
  platform: "neutral",
  unbundle: true,
  dts: true,
  clean: true,
  copy: [
    { from: "src/styles.css", to: "dist" },
    // Each component's instructions, in the same folder as its code.
    { from: "src/*/*.md", to: "dist", flatten: false },
  ],
});
