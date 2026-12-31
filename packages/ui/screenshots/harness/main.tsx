import { createRoot } from "react-dom/client";
import { Density } from "../../src/components/density/density";
import "./harness.css";

// Renders one sample, chosen by the address:
//   /?component=<folder>&sample=<export>&theme=<light|dark>
// or one state of a block's example:
//   /?block=<folder>&sample=<export>&theme=<light|dark>
// With &density=compact the sample stands in a compact region. The page itself is comfortable (see theme.css).
// or one sample of a plug-in (the folder packages/plugin-<name>):
//   /?plugin=<name>&component=<folder>&sample=<export>&theme=<light|dark>
type Sample = () => React.ReactNode;
const modules = import.meta.glob<Record<string, Sample>>("../../src/components/*/*.samples.tsx", { eager: true });

const blocks = import.meta.glob<Record<string, Sample>>("../../src/blocks/*/*.example.tsx", { eager: true });

// Read apart from the components above: how those are found does not change.
const plugins = import.meta.glob<Record<string, Sample>>("../../../plugin-*/src/*/*.samples.tsx", { eager: true });
// A plug-in's own stylesheet, after the theme, as a client loads it.
import.meta.glob("../../../plugin-*/src/styles.css", { eager: true });

const params = new URLSearchParams(location.search);
const component = params.get("component") ?? "";
const sample = params.get("sample") ?? "";
const theme = params.get("theme") ?? "light";

if (theme !== "light") document.documentElement.dataset.theme = theme;
const dense = params.get("density") === "compact";

const block = params.get("block");
const plugin = params.get("plugin");
const entry = block
  ? Object.entries(blocks).find(([path]) => path.endsWith(`/${block}/${block}.example.tsx`))
  : plugin
  ? Object.entries(plugins).find(([path]) => path.endsWith(`/plugin-${plugin}/src/${component}/${component}.samples.tsx`))
  : Object.entries(modules).find(([path]) => path.endsWith(`/${component}/${component}.samples.tsx`));
const render = entry?.[1][sample];
const root = createRoot(document.getElementById("root")!);

if (render) {
  // The fonts first, then the sample. A browser's own control, such as a select, keeps something of the font that was
  // there when it was first laid out. While our font was still on its way that was a font of the machine, so the same
  // sample was drawn differently on two machines (#318).
  const faces = ['400 1em "Inter Variable"', '500 1em "Inter Variable"', '600 1em "Inter Variable"', '500 1em "Space Grotesk"', '700 1em "Space Grotesk"', '400 1em "JetBrains Mono Variable"'];
  // A face that does not come would leave the sample in a font of the machine, and a picture of that must be neither
  // compared nor written. So the sample is not drawn, and the page says which face it was (#515). `load` rejects when the
  // file does not come, and answers with no face for a name that nothing has.
  // WebKit does not settle `load` when both files of a face fail (woff2, then woff) until the face is asked for again, so it
  // is asked every half second until there is an answer (#572).
  const load = (face: string) => {
    let again = 0;
    const answer = new Promise<FontFace[]>((resolve, reject) => {
      const ask = () => void document.fonts.load(face).then(resolve, reject);
      ask();
      again = window.setInterval(ask, 500);
    });
    return answer.finally(() => clearInterval(again));
  };
  void Promise.all(
    faces.map((face) => load(face).then((found) => (found.length ? null : `${face} (no such face)`), () => `${face} (did not load)`)),
  ).then((missing) => {
    const names = missing.filter(Boolean);
    if (names.length) root.render(<pre data-sample-error>{`A font is missing: ${names.join(", ")}.`}</pre>);
    else root.render(<div data-sample-ready style={{ padding: 16 }}>{dense ? <Density value="compact">{render()}</Density> : render()}</div>);
  });
} else {
  root.render(<pre data-sample-missing>{`No sample "${sample}" for component "${component}".`}</pre>);
}
