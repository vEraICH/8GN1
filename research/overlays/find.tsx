// The page for a phone, for the Combobox (`?show=find`): three fields to type in, with the keyboard up. The second one stands
// low on the page, where the keyboard comes. `in=several` shows one field for several choices, `in=people` a person in a row of details, as text until it is tapped. `in=dialog` and `in=popover` put the first field into one of those.
// Each answer stands right above its field, so that it cannot be scrolled out of sight. The last word is there too.
import * as React from "react";
import { Button } from "../../packages/ui/src/components/button/button";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem } from "../../packages/ui/src/components/combobox/combobox";
import { Field } from "../../packages/ui/src/components/input/input";
import { PeopleGroup, PeoplePicker } from "../../packages/ui/src/components/people-picker/people-picker";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "../../packages/ui/src/components/dialog/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "../../packages/ui/src/components/popover/popover";

const COUNTRIES = "Austria Belgium Brazil Denmark Finland France Germany India Japan Kenya Mexico Norway Portugal Spain Thailand Vietnam".split(" ");
const CITIES = "Accra Berlin Bogotá Cairo Dublin Hanoi Lima Lisbon London Madrid Nairobi Oslo Paris Quito Rome Seoul Tokyo".split(" ");
const STEPS = {
  Country: { items: COUNTRIES, type: "ger", want: "Germany", ask: "Tap the field, type ger, and tap Germany." },
  City: { items: CITIES, type: "bog", want: "Bogotá", ask: "Tap the field, type bog, and tap Bogotá." },
  Harbour: { items: CITIES, type: "xx", want: "Oslo", ask: "Tap the field, type xx, and tap the empty place." },
} as const;
type Name = keyof typeof STEPS;
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

/** What is wrong with the open panel, as a person would see it. */
function wrong(name: Name) {
  const p = [...document.querySelectorAll<HTMLElement>("[data-panel]")].find((e) => e.dataset.state === "open" && e.getBoundingClientRect().width);
  if (!p) return "NOTHING is open.";
  const seen = window.visualViewport!, top = seen.pageTop - scrollY, bottom = top + seen.height;
  const r = p.getBoundingClientRect(), f = document.querySelector(`[data-b="${name}"]`)!.getBoundingClientRect();
  if (Math.min(Math.abs(r.top - f.bottom), Math.abs(f.top - r.bottom)) > 6) return "the list is NOT beside its field.";
  if (r.bottom > bottom + 1) return "the list is UNDER the keyboard.";
  return r.top < top - 1 ? "the list is cut off ABOVE." : "";
}

export function Find({ inside }: { inside: string | null }) {
  const [said, setSaid] = React.useState<Partial<Record<Name, string>>>({});
  const [good, setGood] = React.useState<Partial<Record<Name, boolean>>>({});
  const names = (inside ? ["Country"] : Object.keys(STEPS)) as Name[];
  const field = (name: Name) => <Step key={name} name={name} said={said[name]} say={(ok, words) => { setSaid((s) => ({ ...s, [name]: words })); if (ok !== null) setGood((g) => ({ ...g, [name]: ok && g[name] !== false })); }} />;
  const bad = names.filter((n) => good[n] === false), left = names.filter((n) => !good[n]);
  const end = bad.length ? `Something did not work: ${bad.join(", ")}.` : left.length ? `Not finished. Still to do: ${left.join(", ")}.` : "Everything worked. You are done.";
  const done = bad.length > 0 || !left.length;
  React.useEffect(() => { if (done) fetch("./found", { method: "POST", body: `Combobox${inside ? ` in a ${inside}` : ""}: ${end}\n${JSON.stringify(said)}\n${navigator.userAgent}` }).catch(() => {}); }, [done]); // eslint-disable-line
  const word = <p data-end className={`text-small ${done ? "role-strong" : "role-subtle"}`}>{end}</p>;
  if (inside === "several") return <Several />;
  if (inside === "people") return <People />;
  if (inside) return (
    <main className="grid gap-3 p-4 text-small role-default">
      <h1 className="text-title role-strong">A field in a {inside}</h1>{word}
      {inside === "dialog"
        ? <Dialog><DialogTrigger asChild><Button data-b="Open">Open</Button></DialogTrigger><DialogContent aria-describedby={undefined}><DialogTitle>Ship from</DialogTitle>{field("Country")}</DialogContent></Dialog>
        : <Popover><PopoverTrigger asChild><Button data-b="Open">Open</Button></PopoverTrigger><PopoverContent align="start" className="w-72 p-3" aria-label="Ship from" onOpenAutoFocus={(e) => e.preventDefault()}>{field("Country")}</PopoverContent></Popover>}
    </main>
  );
  return (
    <main className="grid gap-3 p-4 text-small role-default">
      <h1 className="text-title role-strong">Three fields to type in</h1>
      <p>Each field says what to do, and then what happened.</p>
      {field("Country")}
      <div data-empty className="corner-md border border-dashed border-border p-4 text-center role-subtle">The empty place</div>
      {field("Harbour")}
      {/* The last field stands low on the page, where the keyboard comes. */}
      <div style={{ height: "max(40px, calc(100svh - 620px))" }} />
      {field("City")}
      {word}
      <div style={{ height: 60 }} />
    </main>
  );
}

/** Several choices, with the keyboard up: add one, then take one away with a tap on its button. */
function Several() {
  const [value, setValue] = React.useState(["Austria"]);
  const added = React.useRef(false);
  const said = value.join() === "Germany" ? "It worked: only Germany is left." : value.includes("Germany") ? "Germany is in the field. Now tap the small cross at Austria." : "Tap the field, type ger, and tap Germany.";
  const end = value.join() === "Germany" ? "Everything worked. You are done." : added.current && !value.includes("Germany") ? "Something did not work: Germany went away." : "Not finished.";
  if (value.includes("Germany")) added.current = true;
  const done = !end.startsWith("Not");
  React.useEffect(() => { if (done) fetch("./found", { method: "POST", body: `Combobox, several: ${end}\n${navigator.userAgent}` }).catch(() => {}); }, [done]); // eslint-disable-line
  return (
    <main className="grid gap-3 p-4 text-small role-default">
      <h1 className="text-title role-strong">Several choices in one field</h1>
      <p data-end className={done ? "role-strong" : "role-subtle"}>{end}</p>
      <label htmlFor="Countries"><b>Countries.</b> <span data-said="Countries">{said}</span></label>
      <div data-box="Countries">
        <Combobox multiple value={value} onValueChange={setValue}>
          <ComboboxInput id="Countries" data-b="Countries" />
          <ComboboxContent data-panel="">
            <ComboboxEmpty>Nothing matches.</ComboboxEmpty>
            {COUNTRIES.map((i) => <ComboboxItem key={i} value={i}>{i}</ComboboxItem>)}
          </ComboboxContent>
        </Combobox>
      </div>
      <div style={{ height: 300 }} />
      <div data-empty className="corner-md border border-dashed border-border p-4 text-center role-subtle">The empty place</div>
    </main>
  );
}

/** A person in a row of details. It is text; a tap makes it the field, and the keyboard must come with that one tap. */
const TEAM = ["Noor Salim", "Kit Marlow", "Robin Stone", "Ada Quill", "Sam Okoro", "Mia Lund"].map((name) => ({ id: name, name }));
function People() {
  const [value, setValue] = React.useState<string | null>("Noor Salim");
  const [open, setOpen] = React.useState(0), [closed, setClosed] = React.useState(0), chosen = React.useRef(0);
  // The panel belongs to the picker, so the page marks it for the one who asks.
  React.useEffect(() => { const look = new MutationObserver(() => document.querySelectorAll<HTMLElement>("[data-8gn1-combobox-content]:not([data-panel])").forEach((e) => (e.dataset.panel = ""))); look.observe(document, { childList: true, subtree: true }); return () => look.disconnect(); }, []);
  const again = chosen.current > 0 && open > chosen.current && closed >= open;
  const end = value !== "Noor Salim" && value !== "Ada Quill" ? `Something did not work: ${value ?? "nobody"} was chosen.` : again && value === "Ada Quill" ? "Everything worked. You are done." : "Not finished.";
  const said = value === "Noor Salim" ? "Tap the name Noor Salim, type ada, and tap Ada Quill." : again ? "It worked: Ada Quill is still there." : "Now tap Ada Quill, and then tap the empty place.";
  const done = !end.startsWith("Not");
  React.useEffect(() => { if (done) fetch("./found", { method: "POST", body: `PeoplePicker, inline: ${end}\n${navigator.userAgent}` }).catch(() => {}); }, [done]); // eslint-disable-line
  return (
    <main className="grid gap-3 p-4 text-small role-default">
      <h1 className="text-title role-strong">A person in a row of details</h1>
      <p data-end className={done ? "role-strong" : "role-subtle"}>{end}</p>
      <p data-said="Owner">{said}</p>
        <Field label="Owner" htmlFor="Owner" orientation="horizontal">
          <PeoplePicker inline id="Owner" aria-label="Owner" data-b="Owner" value={value} onValueChange={(v) => { chosen.current = open; setValue(v); }} onOpenChange={(is) => (is ? setOpen((n) => n + 1) : setClosed((n) => n + 1))}>
            <PeopleGroup label="Team" people={TEAM} />
          </PeoplePicker>
        </Field>
      <div style={{ height: 330 }} />
      <div data-empty className="corner-md border border-dashed border-border p-4 text-center role-subtle">The empty place</div>
    </main>
  );
}

function Step({ name, said, say }: { name: Name; said?: string; say: (good: boolean | null, words: string) => void }) {
  const { items, type, want, ask } = STEPS[name], half = name === "Harbour";
  const [value, setValue] = React.useState<string | null>(half ? "Oslo" : null), fault = React.useRef("");
  const look = async (typed: string) => {
    if (typed.toLowerCase() !== type) return;
    await wait(700);
    const w = wrong(name);
    if (w && document.activeElement === document.querySelector(`[data-b="${name}"]`)) { fault.current = w; say(false, `Typed: ${w}`); }
  };
  const closed = async () => {
    await wait(400);
    const text = document.querySelector<HTMLInputElement>(`[data-b="${name}"]`)?.value;
    if (fault.current) return;
    if (text === want) say(true, half ? `It worked: the field says ${want} again.` : `It worked: ${want}.`);
    else say(text ? false : null, text ? `the field says ${text}, and that is WRONG.` : ask);
  };
  return (
    <div className="grid gap-1.5">
      <label htmlFor={name}><b>{name}.</b> <span data-said={name}>{said ?? ask}</span></label>
      <Combobox value={value} onValueChange={setValue} onInputValueChange={look} onOpenChange={(open) => void (!open && closed())}>
        <ComboboxInput id={name} data-b={name} aria-label={name} placeholder={`Choose a ${name.toLowerCase()}`} />
        <ComboboxContent data-panel="">
          <ComboboxEmpty>Nothing matches.</ComboboxEmpty>
          {items.map((i) => <ComboboxItem key={i} value={i}>{i}</ComboboxItem>)}
        </ComboboxContent>
      </Combobox>
    </div>
  );
}
