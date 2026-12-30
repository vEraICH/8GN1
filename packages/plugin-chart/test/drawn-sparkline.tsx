import { flushSync } from "react-dom";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { Sparkline } from "@8gn1/plugin-chart";
import { Density, Table, TableBody, TableCell, TableRow, Tabs, TabsContent, TabsList, TabsTrigger } from "@8gn1/ui";

/* A page for the check of a sparkline in a real browser: packages/ui/screenshots/sparkline.spec.ts. */

const data = (...values: (number | null)[]) => values.map((n) => ({ n }));
export const cases = {
  weeks: data(412, 365, 498, 540, 477, 603, 588, 644),
  rising: data(0, 1, 2, 3, 4, 5, 6, 7),
  alone: data(null, null, 5, null, null),
  one: data(5),
  zero: data(0, 0, 0),
  many: data(...Array.from({ length: 2000 }, (_, i) => Math.round(Math.sin(i / 7) * 100))),
};
type Case = keyof typeof cases;
const spark = (name: Case = "weeks", more: { size?: "sm" | "md" | "lg"; className?: string; loading?: boolean } = {}) => <Sparkline data={cases[name]} field="n" label="Landed" {...more} />;

let root: ReturnType<typeof createRoot> | undefined;
const stage = () => {
  root?.unmount();
  document.body.replaceChildren();
  return document.body.appendChild(document.createElement("div"));
};
const draw = (node: React.ReactNode) => {
  const place = stage();
  root = createRoot(place);
  flushSync(() => root!.render(node));
  return place;
};
const box = (element: Element) => element.getBoundingClientRect();
// Where a line runs is asked of its drawing: in Firefox the box of a path holds its stroke too.
const sparks = () => [...document.querySelectorAll("[data-8gn1-chart]")];

/** One case, alone, in a box with some room around it, to be looked at. */
export function show(name: Case, { direction = "ltr", loading = false } = {}) {
  draw(
    <div dir={direction} className="w-fit p-4 text-body" id="shot">
      {spark(name, { loading })}
    </div>,
  );
}

/** Turns the page around the drawing, which is not drawn again. */
export const turn = () => void (document.getElementById("shot")!.dir = "rtl");

/** Turns the page, but not the part of it the drawing is in: English numbers in an Arabic page. */
export const turnAround = () => void (document.documentElement.dir = "rtl");

/** What a person copies who marks a sentence with a sparkline in it. */
export function copied() {
  draw(<p className="text-body">Landed {spark()} this week</p>);
  getSelection()!.selectAllChildren(document.querySelector("p")!);
  return getSelection()!.toString();
}

/** A paragraph of two lines, with and without a sparkline: how tall each is, and how far the lowest number is from the
    line the letters stand on. A line of zeros lies at the very bottom of the drawing. */
export function inText() {
  const found: { where: string; grows: number; off: number }[] = [];
  for (const text of ["text-caption", "text-small", "text-body", "text-title"])
    for (const size of ["sm", "md"] as const)
      for (const density of ["comfortable", "compact"] as const) {
        draw(
          <Density value={density}>
            <p className={`${text} whitespace-nowrap`}>
              Landed this week
              <br />
              and more
            </p>
            <p className={`${text} whitespace-nowrap`}>
              Landed <span style={{ display: "inline-block" }} data-base="" /> {spark("zero", { size })} this week
              <br />
              and more
            </p>
          </Density>,
        );
        const [plain, drawn] = [...document.querySelectorAll("p")];
        const drawing = box(document.querySelector("[data-8gn1-chart] svg")!);
        found.push({ where: `${text} ${size} ${density}`, grows: box(drawn!).height - box(plain!).height, off: drawing.bottom - box(document.querySelector("[data-base]")!).bottom });
      }
  return found;
}

/** What is wider than its place, or too small to be seen, in narrow places. */
export function narrow() {
  const wrong: string[] = [];
  const place = draw(
    <>
      <p className="w-40 text-body">
        A sentence that wraps {spark()} and goes on {spark("many")} to its end.
      </p>
      <div className="flex w-52 gap-2 text-body">
        <span className="shrink-0">A label that stays whole</span>
        {spark()}
      </div>
      <div className="flex w-10 text-body">{spark("weeks", { className: "w-full" })}</div>
      <div style={{ width: 50 }}>{spark()}</div>
      {[40, 80, 600].map((width) => (
        <div key={width} style={{ width }}>
          {spark("many", { className: "w-full" })}
        </div>
      ))}
      <div className="flex w-40 text-body">
        <span className="shrink-0">A label that takes the whole row</span>
        {spark()}
      </div>
    </>,
  );
  // The boxes of a given width are as wide as they were made. Nothing else may be wider than its place.
  for (const one of [...place.children].slice(0, 2)) if (one.scrollWidth > one.clientWidth) wrong.push(`wider than its place: ${one.className}`);
  const widths = sparks().map((one) => Math.round(box(one).width));
  // Five letters' size wide, where no width is given.
  const usual = Math.round(5 * Number.parseFloat(getComputedStyle(sparks()[0]!).fontSize));
  if (widths[0] !== usual || widths[1] !== usual) wrong.push(`without a width: ${widths.slice(0, 2)}, for ${usual}`);
  if (widths[2]! < 30 || widths[2]! > usual) wrong.push(`in a row that shrinks: ${widths[2]}`);
  if (widths[3]! < 30 || widths[3]! > 38) wrong.push(`in a row narrower than itself: ${widths[3]}`);
  if (widths[4] !== 50) wrong.push(`without a width, in a narrower box: ${widths[4]}`);
  if (widths.slice(5, 8).join() !== "40,80,600") wrong.push(`with a width: ${widths.slice(5, 8)}`);
  if (widths[8]! < 30) wrong.push(`in a row with no room left: ${widths[8]}`);
  for (const one of sparks()) {
    const [outer, drawing] = [box(one), box(one.querySelector("svg")!)];
    // Two pixels of room at each end, for half a stroke and half a dot.
    const [start, end] = [drawing.left - outer.left, outer.right - drawing.right];
    if (Math.abs(start - 2) > 0.5 || Math.abs(end - 2) > 0.5) wrong.push(`room at the ends of ${outer.width}: ${start}, ${end}`);
  }
  return wrong;
}

const tick = () => new Promise((done) => setTimeout(done, 50));

/** First drawn in a tab that is closed, and then shown. */
export async function inTab() {
  draw(
    <Tabs defaultValue="one">
      <TabsList aria-label="Parts">
        <TabsTrigger value="one">One</TabsTrigger>
        <TabsTrigger value="two">Two</TabsTrigger>
      </TabsList>
      <TabsContent value="one">Nothing here</TabsContent>
      <TabsContent value="two" forceMount className="data-[state=inactive]:hidden">
        <p className="text-body" id="shot">
          {spark()}
        </p>
      </TabsContent>
    </Tabs>,
  );
  const before = box(sparks()[0]!).width;
  document.querySelectorAll<HTMLElement>("[role=tab]")[1]!.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
  await tick();
  return { before, after: box(sparks()[0]!).width, line: box(document.querySelector("path")!).width };
}

/** A server's page, written into the document as a browser reads it, and then taken over by React. */
export async function fromServer() {
  const page = (
    <p className="text-body">
      Landed {spark()} this week, and nothing {<Sparkline data={[]} field="n" label="Sent" />}.
    </p>
  );
  const place = stage();
  place.innerHTML = renderToString(page);
  const read = () => [place.children.length, place.querySelectorAll("p [data-8gn1-chart]").length, ...[...place.querySelectorAll("[data-8gn1-chart], p")].flatMap((one) => [box(one).left, box(one).top, box(one).width, box(one).height])].join();
  const before = read();
  const errors: string[] = [];
  const spoken = console.error;
  console.error = (...words) => void errors.push(words.join(" "));
  const hydrated = hydrateRoot(place, page, { onRecoverableError: (error) => errors.push(String(error)) });
  await new Promise((done) => setTimeout(done, 200));
  const after = read();
  console.error = spoken;
  hydrated.unmount();
  return { before, after, errors };
}

/** 200 rows of a table: with a sparkline in a cell, and with a plain cell. How long each takes to stand on the page, and to take new numbers. */
export function manyRows() {
  const table = (plain: boolean, turn: number) => (
    <Table>
      <TableBody>
        {Array.from({ length: 200 }, (_, i) => (
          <TableRow key={i}>
            <TableCell>Quay {i + 1}</TableCell>
            <TableCell>{plain ? "412" : <Sparkline data={data(...Array.from({ length: 12 }, (_, j) => (i + j * turn) % 17))} field="n" label={`Quay ${i + 1}, by week`} />}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
  const time = (work: () => void) => {
    const from = performance.now();
    flushSync(work);
    void document.body.offsetHeight;
    return Math.round(performance.now() - from);
  };
  const run = (plain: boolean) => {
    const place = stage();
    root = createRoot(place);
    const first = time(() => root!.render(table(plain, 1)));
    const again = time(() => root!.render(table(plain, 3)));
    return { first, again, row: box(document.querySelector("tr")!).height, nodes: place.querySelectorAll("*").length };
  };
  run(true);
  return { plain: run(true), sparkline: run(false) };
}
