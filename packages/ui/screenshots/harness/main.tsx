import { createRoot } from "react-dom/client";
import "../../src/styles/theme.css";

// Renders one sample, chosen by the address:
//   /?component=<folder>&sample=<export>&theme=<light|dark|tower>
type Sample = () => React.ReactNode;
const modules = import.meta.glob<Record<string, Sample>>("../../src/components/*/*.samples.tsx", { eager: true });

const params = new URLSearchParams(location.search);
const component = params.get("component") ?? "";
const sample = params.get("sample") ?? "";
const theme = params.get("theme") ?? "light";

if (theme !== "light") document.documentElement.dataset.theme = theme;

const entry = Object.entries(modules).find(([path]) => path.endsWith(`/${component}/${component}.samples.tsx`));
const render = entry?.[1][sample];
const root = createRoot(document.getElementById("root")!);

if (render) {
  root.render(<div data-sample-ready style={{ padding: 16 }}>{render()}</div>);
} else {
  root.render(<pre data-sample-missing>{`No sample "${sample}" for component "${component}".`}</pre>);
}
