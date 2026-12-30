import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// What a new Vite app with Tailwind has, and nothing of ours: no build target, no CSS setting.
export default defineConfig({ plugins: [react(), tailwindcss()] });
