// Draws one of our samples, or one of the trial's own pages: ?of=<file>&name=<export>
import { createRoot } from "react-dom/client";
import "./pages.css";

type Draw = () => React.ReactNode;
const files = import.meta.glob<Record<string, Draw>>(["../../../packages/ui/src/components/*/*.samples.tsx", "../../../packages/plugin-*/src/*/*.samples.tsx", "../broken-drawn.tsx", "../broken-walk.tsx", "../broken-promises.tsx", "../broken-steps.tsx"], { eager: true });
// A plug-in's own stylesheet, after the theme, as a client loads it.
import.meta.glob("../../../packages/plugin-*/src/styles.css", { eager: true });
const asked = new URLSearchParams(location.search);
const file = Object.entries(files).find(([path]) => path.endsWith(`/${asked.get("of")}`))![1];
const Drawn = file[asked.get("name")!]!;
// The same frame as in the package's own harness. A page of the trial draws its own.
createRoot(document.getElementById("root")!).render(asked.has("bare") ? <Drawn /> : <div data-sample-ready style={{ padding: 16 }}>{Drawn()}</div>);
