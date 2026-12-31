// The foundations page: every value the theme gained for 0.2.0, drawn, before any component wears it.
// Nothing here is a component of 8GN1. The boxes are plain elements wearing the theme's classes, so
// what is judged is the foundation itself. Numbers on the page are measured in the reader's browser.
import * as React from "react";
import { Density } from "../../../../packages/ui/src/components/density/density";
import type { Host } from "./chrome";

/** Writes the drawn height of the element before it, so the page cannot disagree with the theme. */
function Px({ of }: { of: "height" | "width" | "font" | "radius" }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [text, setText] = React.useState("");
  React.useEffect(() => {
    const read = () => {
      const el = ref.current?.previousElementSibling;
      if (!el) return;
      const box = el.getBoundingClientRect();
      const css = getComputedStyle(el);
      const n = of === "height" ? box.height : of === "width" ? box.width : parseFloat(of === "font" ? css.fontSize : css.borderTopLeftRadius);
      const line = of === "font" ? ` on ${Math.round(parseFloat(css.lineHeight) * 100) / 100}` : "";
      setText(`${Math.round(n * 1000) / 1000}${line}`);
    };
    read();
    addEventListener("resize", read);
    const seen = new MutationObserver(read);
    seen.observe(document.documentElement, { attributes: true });
    return () => {
      removeEventListener("resize", read);
      seen.disconnect();
    };
  }, [of]);
  return (
    <span ref={ref} className="x-f-px">
      {text}
    </span>
  );
}

const Star = () => (
  <svg className="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />
  </svg>
);

const heights = [
  { name: "Extra small", cls: "control-xs" },
  { name: "Small", cls: "control-sm" },
  { name: "Medium", cls: "control-md" },
  { name: "Large", cls: "control-lg" },
];

function Heights() {
  return (
    <div className="x-f-row">
      {heights.map((h) => (
        <div key={h.cls} className="x-f-cell">
          <span className={`${h.cls} corner-sm inline-flex items-center gap-1.5 border border-border-strong bg-surface px-2.5 font-medium text-foreground`}>
            <Star />
            {h.name}
          </span>
          <Px of="height" />
        </div>
      ))}
    </div>
  );
}

function Form() {
  return (
    <div className="grid gap-3 corner-md border border-border bg-surface p-4">
      <div className="text-body role-strong">New contact</div>
      <div className="grid gap-1">
        <span className="text-small role-subtle">Name</span>
        <span className="control-md corner-sm flex items-center border border-border-strong bg-surface px-2.5 text-placeholder">Ada Lovelace</span>
      </div>
      <div className="flex gap-2">
        <span className="control-md corner-sm inline-flex items-center bg-primary px-3 font-medium text-primary-foreground">Save</span>
        <span className="control-md corner-sm inline-flex items-center border border-border-strong px-3 font-medium text-foreground">Cancel</span>
      </div>
    </div>
  );
}

function Corners({ step }: { step: "sharp" | "default" | "soft" }) {
  return (
    <div data-corners={step} className="x-f-cell">
      <div className="corner-lg grid w-full gap-2 border border-border-strong bg-surface p-3">
        <div className="corner-md grid gap-2 border border-border bg-surface-2 p-3">
          <span className="control-md corner-sm inline-flex w-fit items-center bg-primary px-3 font-medium text-primary-foreground">Save</span>
        </div>
      </div>
      <span className="x-f-px">{step}</span>
    </div>
  );
}

const ladder = [
  { cls: "text-caption", name: "Caption", use: "A count, a time, a label" },
  { cls: "text-small", name: "Small", use: "Help text, a table's cells, small controls" },
  { cls: "text-body", name: "Body", use: "What is read: the default" },
  { cls: "text-title", name: "Title", use: "The title of a card or a section" },
  { cls: "text-heading", name: "Heading", use: "The one heading of a page" },
];

const lift = (shadow: boolean, strong = false) => `${shadow ? "border border-border shadow-overlay" : strong ? "border border-border-strong" : "border border-border"} corner-md bg-surface`;

const Cap = ({ children }: { children: React.ReactNode }) => <span className="x-f-px">{children}</span>;

/** A card with a menu open over it: the hardest case, white over white. */
function Menu({ shadow }: { shadow: boolean }) {
  return (
    <div className="x-f-cell">
      <div className="relative w-full corner-md border border-border bg-surface p-4 pb-24">
        <div className="text-body role-strong">Harbour map</div>
        <div className="text-small role-subtle">Updated two days ago by Robin</div>
        <div className={`${lift(shadow, true)} absolute right-3 top-9 grid w-36 gap-0.5 p-1`}>
          {["Rename", "Duplicate", "Archive"].map((item, i) => (
            <span key={item} className={`corner-sm px-2 py-1 text-small role-default ${i === 0 ? "bg-surface-2" : ""}`}>
              {item}
            </span>
          ))}
        </div>
      </div>
      <Cap>{shadow ? "Decided: a border and a shadow" : "Not chosen: the border alone"}</Cap>
    </div>
  );
}

/** A dialog over a page that is dimmed behind it. */
function Dialog() {
  return (
    <div className="x-f-cell">
      <div className="x-f-shade relative w-full corner-md border border-border bg-surface p-4">
        <div className="text-body role-strong">Harbour map</div>
        <div className="text-small role-subtle">Updated two days ago by Robin</div>
        <div className="h-24" />
        <div className="border-dialog corner-lg absolute inset-x-6 top-6 z-10 grid gap-3 bg-surface p-4">
          <div className="text-title role-strong">Archive this map?</div>
          <div className="text-small role-subtle">You can bring it back within thirty days.</div>
          <div className="flex justify-end gap-2">
            <span className="control-md corner-sm inline-flex items-center border border-border-strong px-3 font-medium text-foreground">Cancel</span>
            <span className="control-md corner-sm inline-flex items-center bg-primary px-3 font-medium text-primary-foreground">Archive</span>
          </div>
        </div>
      </div>
      <Cap>Decided: the page is dimmed, so a border and no shadow</Cap>
    </div>
  );
}

function Tip({ shadow }: { shadow: boolean }) {
  return (
    <div className="x-f-cell">
      <div className="relative w-full corner-md border border-border bg-surface p-4 pb-14">
        <div className="text-body role-strong">Harbour map</div>
        <div className="text-small role-subtle">Updated two days ago by Robin</div>
        <span className={`corner-sm absolute left-24 top-11 bg-foreground px-2 py-1 text-caption font-medium text-surface ${shadow ? "shadow-overlay" : ""}`}>Robin Stone, harbour office</span>
      </div>
      <Cap>{shadow ? "Decided: a shadow" : "Not chosen: no shadow"}</Cap>
    </div>
  );
}

function Hover({ shadow }: { shadow: boolean }) {
  return (
    <div className="x-f-cell">
      <div className="relative w-full corner-md border border-border bg-surface p-4 pb-28">
        <div className="text-body role-strong">Harbour map</div>
        <div className="text-small role-subtle">Updated two days ago by Robin</div>
        <div className={`${lift(shadow, true)} absolute left-20 top-12 grid w-52 gap-1 p-3`}>
          <div className="text-small role-strong">Robin Stone</div>
          <div className="text-small role-subtle">Harbour office. Looks after the maps and the quay signs.</div>
        </div>
      </div>
      <Cap>{shadow ? "Decided: a border and a shadow" : "Not chosen: the border alone"}</Cap>
    </div>
  );
}

function Toast({ shadow }: { shadow: boolean }) {
  return (
    <div className="x-f-cell">
      <div className="relative w-full corner-md border border-border bg-surface p-4 pb-20">
        <div className="text-body role-strong">Harbour map</div>
        <div className="text-small role-subtle">Updated two days ago by Robin</div>
        <div className={`${lift(shadow, true)} absolute bottom-3 right-3 grid w-56 gap-0.5 py-2.5 pl-7 pr-3`}>
          <span className="absolute left-3 top-4 size-2 rounded-full bg-success" />
          <div className="text-small role-strong">Map archived</div>
          <div className="text-small role-subtle">You can bring it back within thirty days.</div>
        </div>
      </div>
      <Cap>{shadow ? "Decided: a border and a shadow" : "Not chosen: the border alone"}</Cap>
    </div>
  );
}

/** The six in order, each with the value the theme gives it in the region around it. */
function Charts() {
  const ref = React.useRef<HTMLDivElement>(null);
  const [values, setValues] = React.useState<string[]>([]);
  React.useEffect(() => {
    const css = getComputedStyle(ref.current!);
    setValues(chartColours.map((_, i) => css.getPropertyValue(`--chart-${i + 1}`).trim()));
  }, []);
  return (
    <div ref={ref} className="x-f-row">
      {chartColours.map((cls, i) => (
        <div key={cls} className="x-f-cell">
          <span className={`${cls} corner-sm h-12 w-16`} />
          <span className="text-caption role-default">{i + 1}</span>
          <span className="x-f-px">{values[i]}</span>
        </div>
      ))}
    </div>
  );
}

const chartColours = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5", "bg-chart-6"];

function Part({ title, children, note }: { title: string; note: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="x-words-part">
      <h2 className="x-sect">{title}</h2>
      <p className="x-f-note">{note}</p>
      {children}
    </section>
  );
}

const Fig = ({ label, children }: { label?: string; children: React.ReactNode }) => (
  <div className="x-fig">
    {label ? <div className="text-label x-f-label">{label}</div> : null}
    {children}
  </div>
);

export function FoundationsPage({ host }: { host: Host }) {
  return (
    <main>
      <div className="x-wrap x-page-head">
        <a className="x-crumb" href={host.href({ kind: "home" })}>
          8GN1
        </a>
        <h1 className="x-h1">Foundations</h1>
        <p className="x-lede">The values every component of 0.2.0 will be drawn from: room, height, corners, text and edges. No component wears them yet. The numbers are measured in your browser. Use the switch in the top bar for the dark theme.</p>
      </div>
      <div className="x-wrap">
        <div className="x-words x-f">
          <Part title="Density" note="One value, the spacing step, sets every gap, padding and height. A page starts comfortable, which has a sixth more room than compact; Density makes a region compact. Text is one size in both. On a phone every region is comfortable, so the two figures below are then the same.">
            <Fig label="Comfortable">
              <Density value="comfortable">
                <Form />
              </Density>
            </Fig>
            <Fig label="Compact">
              <Density value="compact">
                <Form />
              </Density>
            </Fig>
          </Part>

          <Part title="Control heights" note="Four names, and one name is one height on every control. Extra small and small carry the small text step; medium and large carry the body step. The icon is four steps wide, so it grows with density too. To judge here: is the icon right in comfortable, and is the text right for each height?">
            <Fig label="Comfortable">
              <Density value="comfortable">
                <Heights />
              </Density>
            </Fig>
            <Fig label="Compact">
              <Density value="compact">
                <Heights />
              </Density>
            </Fig>
          </Part>

          <Part title="Corners" note="One dial and three corners worked out from it: small for a control, medium for a card, large for a dialog. A theme picks a step by name.">
            <Fig>
              <div className="x-f-row x-f-three">
                <Corners step="sharp" />
                <Corners step="default" />
                <Corners step="soft" />
              </div>
            </Fig>
          </Part>

          <Part title="The type ladder" note="Five steps, each a size with its line height.">
            <Fig>
              <div className="grid gap-3">
                {ladder.map((step) => (
                  <div key={step.cls} className="x-f-type">
                    <div>
                      <span className={`${step.cls} role-default`}>{step.name}</span>
                      <Px of="font" />
                    </div>
                    <span className="text-small role-subtle">{step.use}</span>
                  </div>
                ))}
              </div>
            </Fig>
          </Part>

          <Part title="Text roles" note="Three roles, each a colour and a weight together: strong, default and subtle. The small capital label is a named option, for a heading over a group in a dense place.">
            <Fig>
              <div className="grid max-w-sm gap-3 corner-md border border-border bg-surface p-4">
                <div className="text-label">Next departure</div>
                <div>
                  <div className="text-title role-strong">Quay 4 to the old harbour</div>
                  <div className="text-body role-default">The ferry leaves every twenty minutes until the evening.</div>
                  <div className="text-small role-subtle">Updated two minutes ago</div>
                </div>
              </div>
            </Fig>
          </Part>

          <Part title="Shadows" note="A shadow means one thing in 8GN1: this floats above a live page. A card and a button lie on the page, so they have none. A menu and a popover float, so they keep today's border and shadow. A dialog dims the page behind it, and that shade does the lifting, so it has a border and no shadow.">
            <Fig label="Decided">
              <div className="x-f-row x-f-two">
                <Menu shadow />
                <Dialog />
              </div>
            </Fig>
            <Fig label="For comparison: a menu with its border alone">
              <div className="x-f-row x-f-two">
                <Menu shadow />
                <Menu shadow={false} />
              </div>
            </Fig>
          </Part>

          <Part title="Three more that float" note="A tooltip, a hover card and a message float above a live page too, so each keeps its shadow. The second drawing of each shows what was not chosen.">
            <Fig label="Tooltip">
              <div className="x-f-row x-f-two">
                <Tip shadow />
                <Tip shadow={false} />
              </div>
            </Fig>
            <Fig label="Hover card">
              <div className="x-f-row x-f-two">
                <Hover shadow />
                <Hover shadow={false} />
              </div>
            </Fig>
            <Fig label="Message">
              <div className="x-f-row x-f-two">
                <Toast shadow />
                <Toast shadow={false} />
              </div>
            </Fig>
          </Part>

          <Part title="The focus ring" note="Drawn as an outline. It looks the same as today's, and it is still drawn on a page that forces its own colours. The second box can take focus: press Tab to reach it.">
            <Fig>
              <div className="x-f-row">
                <div className="x-f-cell">
                  <span className="control-md corner-sm x-f-ring inline-flex items-center border border-border-strong bg-surface px-3 font-medium text-foreground">Focused</span>
                  <span className="x-f-px">As it is drawn</span>
                </div>
                <div className="x-f-cell">
                  <a href="#top" className="control-md corner-sm focus-ring inline-flex items-center border border-border-strong bg-surface px-3 font-medium text-foreground no-underline">
                    Press Tab
                  </a>
                  <span className="x-f-px">The real one</span>
                </div>
              </div>
            </Fig>
          </Part>

          <Part title="Tones" note="Five tones say what kind of news something is: neutral, success, warning, danger and accent. Each has three colours: a pale fill, a mark for an icon or a dot, and a shade for words on the fill. Accent follows the brand colour. Badge and Banner will wear these; neither is built yet.">
            <Fig>
              <div className="x-f-row">
                {[
                  ["neutral", "bg-neutral-bg", "text-neutral-text", "bg-neutral"],
                  ["success", "bg-success-bg", "text-success-text", "bg-success"],
                  ["warning", "bg-warning-bg", "text-warning-text", "bg-warning"],
                  ["danger", "bg-danger-bg", "text-danger-text", "bg-danger"],
                  ["accent", "bg-accent-bg", "text-accent-text", "bg-accent"],
                ].map(([tone, fill, words, mark]) => (
                  <div key={tone} className="x-f-cell">
                    <span className={`${fill} ${words} corner-sm inline-flex items-center gap-1.5 px-2 py-0.5 text-caption font-medium`}>
                      <span className={`${mark} size-1.5 rounded-full`} />
                      {tone}
                    </span>
                    <span className="x-f-px">{tone}</span>
                  </div>
                ))}
              </div>
            </Fig>
          </Part>

          <Part title="Chart colours" note="Six colours for the series of a chart, always taken in this order. A seventh is never made up. The tones are not series colours. In light, 2 to 5 are pale on white, so a chart also has its labels and its table. No chart is built yet.">
            <Fig label="Light">
              <div data-theme="light" className="x-f-surface x-f-surface-light">
                <Charts />
              </div>
            </Fig>
            <Fig label="Dark">
              <div data-theme="dark" className="x-f-surface">
                <Charts />
              </div>
            </Fig>
          </Part>
        </div>
      </div>
    </main>
  );
}
