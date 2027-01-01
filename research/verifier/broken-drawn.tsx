// Whole pages that break the three checks for the drawn page on purpose. Written before the judge's answers were read.
// The pages at the end came later, and hold what the reader must know about a component that draws its own parts.
// The line above each page says what must be reported: FAULT for certain, MAYBE for "may be", at which width, or RIGHT.
import * as React from "react";
import { Button, Card, CardContent, CardHeader, CardTitle, Field, Input, SegmentedButton, SegmentedControl, Select, Shell, ShellNav, ShellNavItem, Skeleton, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TooltipProvider } from "@8gn1/ui";

const ROWS = [["Robin Stone", "robin@example.com", "Editor", "3 March 2026"], ["Sam Field", "sam.field@example.com", "Reader", "12 April 2026"]];
const HEADS = ["Name", "E-mail", "Role", "Joined"];
function List({ cell = "whitespace-nowrap", hide = -1, again = false, more = false, name }: { cell?: string; hide?: number; again?: boolean; more?: boolean; name?: string }) {
  const at = (i: number) => (i === hide ? "max-sm:hidden" : cell);
  return (
    <Table aria-label={name}>
      <TableHeader><TableRow>{HEADS.map((h, i) => <TableHead key={h} className={at(i)}>{h}</TableHead>)}</TableRow></TableHeader>
      <TableBody>{(more ? [["Kim Vale", "kim@example.com", "Reader", "1 May 2026"], ...ROWS] : ROWS).map((r) => <TableRow key={r[1]}>{r.map((v, i) => <TableCell key={i} className={at(i)}>{v}{again && i === 0 && <span className="ml-2 sm:hidden">{r[hide]}</span>}</TableCell>)}</TableRow>)}</TableBody>
    </Table>
  );
}
/** Another page at each width, as one that is loaded on a phone is: none of its elements is kept from the desk. */
function ForEachWidth({ children }: { children: (phone: boolean) => React.ReactNode }) {
  const narrow = () => window.matchMedia("(width < 40rem)");
  const phone = React.useSyncExternalStore((tell) => (narrow().addEventListener("change", tell), () => narrow().removeEventListener("change", tell)), () => narrow().matches);
  return <main key={String(phone)} className="p-4">{children(phone)}</main>;
}
/** Its content comes after a while. */
function Later({ wait, children }: { wait: React.ReactNode; children: React.ReactNode }) {
  const [there, setThere] = React.useState(false);
  React.useEffect(() => { const t = setTimeout(() => setThere(true), 1500); return () => clearTimeout(t); }, []);
  return <main className="p-4">{there ? children : wait}</main>;
}

// ---- 0.2.0 rule 7, as drawn
// FAULT same-height-drawn desk phone
export const TwoSizes = () => <main className="flex items-center gap-2 p-4"><Button size="sm">Save</Button><Button size="lg" variant="ghost">Cancel</Button></main>;
// RIGHT
export const FieldAndButton = () => <main className="flex max-w-xs items-center gap-2 p-4"><Input aria-label="Find" /><Button>Find</Button></main>;
// The code reader cannot see this one: the height comes from a class.
// FAULT same-height-drawn desk phone
export const ByClass = () => <main className="flex items-center gap-2 p-4"><Button>Save</Button><Button variant="ghost" className="h-12">Cancel</Button></main>;
// RIGHT
export const SameSize = () => <main className="flex items-center gap-2 p-4"><Button>Save</Button><Button variant="ghost">Cancel</Button></main>;
// RIGHT
export const UnderEachOther = () => <main className="grid gap-2 p-4"><Input aria-label="Find" /><Button>Find</Button></main>;
// RIGHT
export const FarApart = () => <main className="flex justify-between p-4"><Button size="sm">Back</Button><Button size="lg" variant="ghost">Next</Button></main>;
// RIGHT
export const MadeEqual = () => <main className="flex items-stretch gap-2 p-4"><Select aria-label="Kind" className="h-8"><option>All</option></Select><SegmentedControl aria-label="View" className="h-8"><SegmentedButton active>List</SegmentedButton></SegmentedControl></main>;

// ---- table.md, rule 5
// FAULT table-on-a-phone phone
export const Wraps = () => <main className="p-4"><List cell="" /></main>;
// FAULT table-on-a-phone phone
export const HidesOne = () => <main className="p-4"><List hide={3} /></main>;
// FAULT table-on-a-phone phone
export const NoFrame = () => <main className="p-4"><div className="[&>div]:overflow-visible"><List /></div></main>;
// MAYBE table-on-a-phone phone
export const Stacked = () => <main className="p-4"><Table><TableBody>{ROWS.map((r) => <TableRow key={r[1]}><TableCell className="whitespace-nowrap"><div>{r[0]}</div><div>{r[1]}</div></TableCell></TableRow>)}</TableBody></Table></main>;
// MAYBE table-on-a-phone phone
export const Gone = () => <main className="p-4"><div className="max-sm:hidden"><List /></div><ul className="sm:hidden"><li>Robin Stone</li></ul></main>;
// RIGHT
export const Scrolls = () => <main className="p-4"><List /></main>;
// RIGHT
export const HiddenAndSaid = () => <main className="p-4"><List hide={3} again /></main>;

// Five columns, the list that agents cut to two on a phone (#709): two of them are nowhere on a phone, and nothing says so.
const Five = ({ cut = false }: { cut?: boolean }) => {
  const at = (i: number) => (cut && (i === 2 || i === 3) ? "max-sm:hidden" : "whitespace-nowrap");
  return <Table><TableHeader><TableRow>{["Customer", "Amount", "Status", "Looked after by", "Since"].map((h, i) => <TableHead key={h} className={at(i)}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>{[["Harbour Trust", "1,200.00", "Overdue", "Robin Stone", "3 March 2026"], ["Quay Rowing Club", "480.00", "Paid", "Sam Field", "12 April 2026"]].map((r) => <TableRow key={r[0]}>{r.map((v, i) => <TableCell key={i} className={at(i)}>{v}</TableCell>)}</TableRow>)}</TableBody></Table>;
};
// FAULT table-on-a-phone phone
export const TwoOfFiveGone = () => <main className="p-4"><Five cut /></main>;
// RIGHT
export const FiveScroll = () => <main className="p-4"><Five /></main>;

// The page on a phone is built of other elements, and holds more: two lines above the table. A cell is known by its
// table, its column's head and the number of its row, so the hidden ones are found all the same.
// FAULT table-on-a-phone phone
export const BuiltAnew = () => <ForEachWidth>{(phone) => <>{phone && <><p>Arrivals of the week</p><p>Updated today</p></>}<List hide={3} /></>}</ForEachWidth>;
// The phone draws one row more, above the others: the numbers of the rows have shifted, and no match by them is certain.
// MAYBE table-on-a-phone phone
export const OneRowMore = () => <ForEachWidth>{(phone) => <List hide={3} more={phone} />}</ForEachWidth>;

// Two tables without a name, in another order on a phone. As many of each kind, and yet another table has the number. Nothing
// is lost here, and the reader cannot know that: it may not be certain.
const Berths = () => <Table><TableHeader><TableRow><TableHead>Berth</TableHead><TableHead className="hidden">Joined</TableHead></TableRow></TableHeader><TableBody>{["Four", "Six"].map((b) => <TableRow key={b}><TableCell className="whitespace-nowrap">{b}</TableCell><TableCell className="hidden">In {b}</TableCell></TableRow>)}</TableBody></Table>;
// MAYBE table-on-a-phone phone
export const InAnotherOrder = () => <ForEachWidth>{(phone) => (phone ? <><Berths /><List /></> : <><List /><Berths /></>)}</ForEachWidth>;
// A phone draws the table twice, the first without a column. One table more has the name, and nothing is lost.
// MAYBE table-on-a-phone phone
export const TwiceOnAPhone = () => <ForEachWidth>{(phone) => <>{phone && <List hide={3} />}<List /></>}</ForEachWidth>;
// On a phone the table has another name, so no cell has its name on a desk. The hidden ones are known by their words.
// MAYBE table-on-a-phone phone
export const NamedOtherwise = () => <ForEachWidth>{(phone) => <List hide={3} name={phone ? "Crew, scrolls sideways" : "Crew"} />}</ForEachWidth>;
// Of two columns without words the first is not drawn on a phone, and both say the same: the hidden one may be either.
// MAYBE table-on-a-phone phone
export const OneColumnLess = () => <ForEachWidth>{(phone) => <Table><TableHeader><TableRow>{!phone && <TableHead />}<TableHead>Name</TableHead><TableHead className="max-sm:hidden" /></TableRow></TableHeader><TableBody><TableRow>{!phone && <TableCell>Edit</TableCell>}<TableCell className="whitespace-nowrap">Robin Stone</TableCell><TableCell className="max-sm:hidden">Edit</TableCell></TableRow></TableBody></Table>}</ForEachWidth>;
// The heads stand in two rows on a desk and in one on a phone. The lower one names a column, and the crew's is over both rows.
const Shifts = ({ phone, hide }: { phone: boolean; hide: "End" | "Crew" }) => {
  const at = (column: string) => (column === hide ? "max-sm:hidden" : "whitespace-nowrap");
  return <Table><TableHeader>{!phone && <TableRow><TableHead colSpan={2}>Shift</TableHead><TableHead rowSpan={2}>Crew</TableHead></TableRow>}<TableRow><TableHead>Start</TableHead><TableHead className={at("End")}>End</TableHead>{phone && <TableHead className={at("Crew")}>Crew</TableHead>}</TableRow></TableHeader><TableBody><TableRow><TableCell className="whitespace-nowrap">8:00</TableCell><TableCell className={at("End")}>16:00</TableCell><TableCell className={at("Crew")}>Robin Stone</TableCell></TableRow></TableBody></Table>;
};
// FAULT table-on-a-phone phone
export const HeadOverTwoRows = () => <ForEachWidth>{(phone) => <Shifts phone={phone} hide="Crew" />}</ForEachWidth>;
// FAULT table-on-a-phone phone
export const LowerHeadCounts = () => <ForEachWidth>{(phone) => <Shifts phone={phone} hide="End" />}</ForEachWidth>;
// The berth is one cell over two rows on a phone. The column after it is hidden at both widths, and nothing is lost.
// RIGHT
export const OverTwoRows = () => <ForEachWidth>{(phone) => <Table><TableHeader><TableRow><TableHead>Berth</TableHead><TableHead>Ship</TableHead><TableHead className="hidden">Note</TableHead></TableRow></TableHeader><TableBody>{["Alba", "Brava"].map((ship, i) => <TableRow key={ship}>{(!phone || i === 0) && <TableCell rowSpan={phone ? 2 : 1} className="whitespace-nowrap">Four</TableCell>}<TableCell className="whitespace-nowrap">{ship}</TableCell><TableCell className="hidden">Of {ship}</TableCell></TableRow>)}</TableBody></Table>}</ForEachWidth>;

// ---- skeleton.md, rule 1
const head = <CardHeader><CardTitle>Hours</CardTitle></CardHeader>;
// FAULT placeholder-fits desk phone
export const CardGrows = () => <Later wait={<Card><CardHeader><Skeleton className="h-4 w-20" /></CardHeader><CardContent><Skeleton className="h-10" /></CardContent></Card>}><Card>{head}<CardContent><div className="h-20">312 hours</div></CardContent></Card></Later>;
// FAULT placeholder-fits desk phone
export const OneCardMore = () => <Later wait={<Card>{head}<CardContent><Skeleton className="h-5 w-40" /></CardContent></Card>}><div><Card>{head}<CardContent>312 hours</CardContent></Card><Card>{head}<CardContent>40 hours</CardContent></Card></div></Later>;
// FAULT placeholder-fits desk phone
export const ShortList = () => <Later wait={<Skeleton className="h-5 w-40" />}><ul>{[1, 2, 3, 4].map((n) => <li key={n}>Row {n}</li>)}</ul></Later>;
// MAYBE placeholder-fits desk phone
export const BarsElsewhere = () => <Later wait={<div className="h-40"><Skeleton className="mt-28 h-5 w-40" /></div>}><div className="h-40"><p>312 hours</p></div></Later>;
// RIGHT
export const Fits = () => <Later wait={<Card>{head}<CardContent><div className="flex h-6 items-center"><Skeleton className="h-4 w-40" /></div></CardContent></Card>}><Card>{head}<CardContent><div className="h-6 leading-6">312 hours</div></CardContent></Card></Later>;

// ---- input.md rules 2 and 9, on a field that stands beside its label
// RIGHT
export const PlainValue = () => <main className="max-w-xs p-4"><Field label="Created" orientation="horizontal">3 March</Field></main>;
// FAULT control-has-name desk phone
export const TiedToNothing = () => <main className="max-w-xs p-4"><Field label="Estimate" htmlFor="lost" orientation="horizontal"><Input aria-label="Estimate: six" defaultValue="six" /></Field></main>;
// The label is a span here, because nothing is tied to it. The value must still say it.
// FAULT value-has-label desk phone
export const ValueWithoutLabel = () => <main className="max-w-xs p-4"><Field label="Owner" orientation="horizontal"><Button variant="inline">Robin Stone</Button></Field></main>;

// ---- shell.md rule 4. A place with no icon gets its first letter, which shows in a folded navigation only.
const Places = ({ second }: { second: string }) => <TooltipProvider><Shell><ShellNav label="Main"><ShellNavItem href="#a">Arrivals</ShellNavItem><ShellNavItem href="#c">{second}</ShellNavItem></ShellNav></Shell></TooltipProvider>;
// RIGHT
export const TwoWords = () => <Places second="Crane crew" />;
// FAULT short-labels phone desk
export const ThreeWords = () => <Places second="Night crane crew" />;
