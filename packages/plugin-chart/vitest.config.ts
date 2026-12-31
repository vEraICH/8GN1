import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    // Both packages are read from their source, as a client's code imports them: by name.
    alias: [
      { find: /^@8gn1\/ui$/, replacement: new URL("../ui/src/index.ts", import.meta.url).pathname },
      { find: /^@8gn1\/ui\/plugin$/, replacement: new URL("../ui/src/plugin.ts", import.meta.url).pathname },
      { find: /^@8gn1\/plugin-chart$/, replacement: new URL("./src/index.ts", import.meta.url).pathname },
    ],
    // The plug-in and 8GN1 must share one React.
    dedupe: ["react", "react-dom"],
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./test-setup.ts"],
    include: ["src/**/*.test.{ts,tsx}", "test/**/*.test.{ts,tsx}"],
  },
});
