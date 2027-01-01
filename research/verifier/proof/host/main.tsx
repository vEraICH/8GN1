import type { ComponentType } from "react";
import { createRoot } from "react-dom/client";
import "./app.css";

// One page of the proof, chosen by the address: /?page=<name of the file in pages/>.
const pages = import.meta.glob<{ default: ComponentType }>("./pages/*.tsx");
const name = new URLSearchParams(location.search).get("page") ?? "";
const load = pages[`./pages/${name}.tsx`];
const root = createRoot(document.getElementById("root")!);
if (load) void load().then(({ default: Page }) => root.render(<Page />));
else root.render(<pre data-missing>{`No page "${name}".`}</pre>);
