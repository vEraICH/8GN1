import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as chart from "@8gn1/plugin-chart";

const root = join(__dirname, "..");
const read = (file: string) => readFileSync(join(root, file), "utf8");
const pkg = JSON.parse(read("package.json")) as { exports: Record<string, unknown>; dependencies?: object; peerDependencies: object };
const manifest = JSON.parse(read("manifest.json")) as { components: Record<string, { file: string }>; landmarks: { name: string }[] };

describe("what a client gets", () => {
  it("stands on Recharts, which the client installs, and on nothing else", () => {
    expect(pkg.dependencies).toBeUndefined();
    expect(Object.keys(pkg.peerDependencies).sort()).toEqual(["@8gn1/ui", "react", "react-dom", "recharts"]);
  });

  it("offers its stylesheet, which tells Tailwind where the class names are", () => {
    expect(pkg.exports["./styles.css"]).toBe("./dist/styles.css");
    expect(read("src/styles.css")).toMatch(/^@source "\.\/";$/m);
  });

  it("the manifest names every component, and each has its instructions", () => {
    expect(Object.keys(manifest.components).sort()).toEqual(Object.keys(chart).sort());
    for (const { file } of Object.values(manifest.components)) expect(existsSync(join(root, "src", file.replace(".md", ""), file))).toBe(true);
  });

  it("the manifest lists the landmarks the code writes", () => {
    const source = ["cartesian-chart.tsx", "chart-frame.tsx", "pie-chart/pie-chart.tsx", "sparkline/sparkline.tsx"].map((file) => read(`src/${file}`)).join();
    const written = new Set(source.match(/data-8gn1-chart-[a-z-]+/g));
    expect(manifest.landmarks.map((one) => one.name).sort()).toEqual([...written].sort());
  });
});
