// The foundations page: every value the theme gained for 0.2.0, drawn, before any component wears it.
// Nothing here is a component of 8GN1. The boxes are plain elements wearing the theme's classes, so
// what is judged is the foundation itself. Numbers on the page are measured in the reader's browser.
import * as React from "react";
import { Density } from "../ui";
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

function Floating({ kind }: { kind: "today" | "border" | "darker" }) {
  const cls = kind === "today" ? "border border-border shadow-overlay" : kind === "border" ? "border-floating" : "border-floating x-f-darker";
  return (
    <div className="x-f-cell">
      <div className="relative w-full corner-md border border-border bg-surface p-4 pb-24">
        <div className="text-body role-strong">Harbour map</div>
        <div className="text-small role-subtle">Updated two days ago by Robin</div>
        <div className={`${cls} corner-md absolute right-3 top-9 grid w-36 gap-0.5 bg-surface p-1`}>
          {["Rename", "Duplicate", "Archive"].map((item, i) => (
            <span key={item} className={`corner-sm px-2 py-1 text-small role-default ${i === 0 ? "bg-surface-2" : ""}`}>
              {item}
            </span>
          ))}
        </div>
      </div>
      <span className="x-f-px">{kind === "today" ? "Today: a border and a shadow" : kind === "border" ? "0.2.0: the stronger border, no shadow" : "If that is too little: a darker line"}</span>
    </div>
  );
}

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
          <Part title="Density" note="One value, the spacing step, sets every gap, padding and height. Comfortable has a sixth more room than compact. Text is one size in both. On a phone every region is comfortable, so the two figures below are then the same.">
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

          <Part title="A floating surface" note="Nothing in 0.2.0 has a shadow, so a menu is lifted off the page by its border alone. This is the hardest case: a white menu over a white card. To judge here, in both themes: does the middle one hold?">
            <Fig>
              <div className="x-f-row x-f-three">
                <Floating kind="today" />
                <Floating kind="border" />
                <Floating kind="darker" />
              </div>
            </Fig>
          </Part>

          <Part title="The focus ring" note="Drawn as an outline, not as a shadow. It looks the same as today's. The second box can take focus: press Tab to reach it.">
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
        </div>
      </div>
    </main>
  );
}
