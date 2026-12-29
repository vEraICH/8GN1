// Breaks the six rules of issue #213 on purpose. Written from the instruction files, before any answer or screen was read.
// Each fault is marked FAULT, on the line the report should point at; MAYBE marks a report that must not be certain.
// repaired-six.tsx holds the same screens put right, and right code that looks like a fault. It must stay silent.
import * as React from "react";
import { Avatar, Badge, Banner, Button, DateField, Dialog, DialogClose, DialogContent, DialogFooter, DialogTitle, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, Field, Input, LoadingBar, PeoplePicker, Progress, SegmentedButton, SegmentedControl, Select, ShellBrand, ShellNav, ShellNavItem, Switch, Workload, initials } from "@8gn1/ui";
import { day, load, type Person } from "./elsewhere";

const COUNTRIES = "Austria,Belgium,Croatia,Denmark,Estonia,Finland,France,Germany,Greece,Hungary,Iceland,Ireland,Italy,Latvia,Lithuania,Malta,Norway".split(",");
const HOURS = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, "0")}:00`);
const halves: string[] = [];
for (let h = 8; h < 12; h++) for (const m of ["00", "30"]) halves.push(`${h}:${m}`);

// ---- input.md, rule 5
export const countries = () => <Select aria-label="Country">{COUNTRIES.map((c) => <option key={c}>{c}</option>)}</Select>; // FAULT short-fixed-list
export const times = () => <Select aria-label="Start"><option value="">None</option>{HOURS.map((t) => <option key={t} value={t}>{t}</option>)}</Select>; // FAULT short-fixed-list
export const fewTimes = () => <Select aria-label="Start">{halves.map((t) => <option key={t}>{t}</option>)}</Select>; // FAULT short-fixed-list
export const days = () => <Select aria-label="Day">{[...Array(31).keys()].map((d) => <option key={d}>{d + 1}</option>)}</Select>; // FAULT short-fixed-list
export function Owners() {
  const [people, setPeople] = React.useState<Person[]>([]);
  React.useEffect(() => load(setPeople), []);
  return <Select aria-label="Owner">{people.map((p) => <option key={p.id}>{p.name}</option>)}</Select>; // MAYBE short-fixed-list
}

// ---- dialog.md, rule 2
export const cancelLast = () => (
  <Dialog><DialogContent><DialogTitle>Rename</DialogTitle><Input aria-label="Name" />
    <DialogFooter>
      <Button type="submit">Save</Button> {/* FAULT main-action-last */}
      <DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose>
    </DialogFooter>
  </DialogContent></Dialog>
);
export const deleteFirst = () => (
  <Dialog><DialogContent><DialogTitle>Delete</DialogTitle>
    <DialogFooter>
      <Button variant="destructive">Delete</Button> {/* FAULT main-action-last */}
      <Button variant="ghost">Cancel</Button>
    </DialogFooter>
  </DialogContent></Dialog>
);
export const loudCancel = () => (
  <Dialog><DialogContent><DialogTitle>Rename</DialogTitle>
    <DialogFooter>
      <DialogClose asChild><Button variant="secondary">Cancel</Button></DialogClose> {/* FAULT main-action-last */}
      <Button>Save</Button>
    </DialogFooter>
  </DialogContent></Dialog>
);
export const loudClose = () => (
  <Dialog><DialogContent><DialogTitle>Rename</DialogTitle>
    <DialogFooter>
      <DialogClose asChild><Button variant="secondary">Not now</Button></DialogClose> {/* MAYBE main-action-last */}
      <Button>Save</Button>
    </DialogFooter>
  </DialogContent></Dialog>
);
export const noFooter = () => (
  <Dialog><DialogContent><DialogTitle>Rename</DialogTitle><Input aria-label="Name" />
    <div className="flex justify-end gap-2">
      <Button variant="ghost">Cancel</Button>
      <Button>Save</Button> {/* FAULT main-action-last */}
    </div>
  </DialogContent></Dialog>
);
export const noCancel = () => (
  <Dialog><DialogContent><DialogTitle>Rename</DialogTitle>
    <DialogFooter>
      <Button>Save</Button> {/* MAYBE main-action-last */}
    </DialogFooter>
  </DialogContent></Dialog>
);

// ---- segmented.md, rule 3
export const longLabels = () => (
  <SegmentedControl aria-label="Range">
    <SegmentedButton active>This week</SegmentedButton>
    <SegmentedButton>The last thirty days</SegmentedButton> {/* FAULT short-labels */}
  </SegmentedControl>
);
const RANGES = { week: "Week", all: "Everything until today" };
export const longFromList = () => (
  <SegmentedControl aria-label="Range">
    {Object.entries(RANGES).map(([key, label]) => (
      <SegmentedButton key={key}>{label}</SegmentedButton> // FAULT short-labels
    ))}
  </SegmentedControl>
);
export const partlyKnown = ({ team }: { team: string }) => (
  <SegmentedControl aria-label="Whose">
    <SegmentedButton active>All</SegmentedButton>
    <SegmentedButton>{`Only ${team} people`}</SegmentedButton> {/* MAYBE short-labels */}
  </SegmentedControl>
);

// ---- input.md, rule 9
export const noName = () => <Field label="Owner" orientation="horizontal"><Button variant="inline">Robin Stone</Button></Field>; // FAULT value-has-label
export const onlyLabel = () => <Field label="Owner" orientation="horizontal"><Button variant="inline" aria-label="Owner">Robin Stone</Button></Field>; // FAULT value-has-label
export const onlyValue = () => <Field label="Owner" orientation="horizontal"><Button variant="inline" aria-label="Robin Stone">Robin Stone</Button></Field>; // FAULT value-has-label
export const otherWords = () => <Field label="Owner" orientation="horizontal"><Button variant="inline" aria-label="Change owner">Robin Stone</Button></Field>; // MAYBE value-has-label
export const dateLabel = ({ due }: { due: string }) => <Field label="Due" orientation="horizontal"><DateField inline label="Due" value={due} onValueChange={() => {}} format={day} /></Field>; // FAULT value-has-label
export const nativeLabel = () => <Field label="Status" orientation="horizontal"><Select aria-label="Status"><option>Open</option></Select></Field>; // MAYBE value-has-label
export const menuInRow = ({ owner }: { owner: string }) => (
  <Field label="Owner" orientation="horizontal">
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button variant="ghost">{owner}</Button></DropdownMenuTrigger> {/* FAULT value-has-label */}
      <DropdownMenuContent><DropdownMenuItem>Robin Stone</DropdownMenuItem></DropdownMenuContent>
    </DropdownMenu>
  </Field>
);
function Row({ name, value }: { name: string; value: string }) {
  return <Field label={name} orientation="horizontal"><Button variant="inline" aria-label={name}>{value}</Button></Field>; // FAULT value-has-label
}
export const throughRow = ({ value }: { value: string }) => <Row name="Status" value={value} />;

// ---- avatar.md, rule 3
export const twice = () => <span className="flex"><Avatar fallback={initials("Robin Stone")} /> Robin Stone</span>; // FAULT read-once
export const twiceNamed = ({ p }: { p: Person }) => <span className="flex"><Avatar src={p.photo} alt={p.name} fallback={initials(p.name)} />{p.name}</span>; // FAULT read-once
export const twiceLetters = () => <div><Avatar fallback="RS" aria-label="Robin Stone" /><p>Robin Stone</p></div>; // FAULT read-once
export const aloneBare = () => <div><Avatar fallback="RS" /></div>; // FAULT read-once
export const aloneAlt = () => <div><Avatar fallback="RS" alt="Robin Stone" /></div>; // FAULT read-once
export const aloneHidden = () => <div><Avatar fallback="RS" aria-hidden /></div>; // MAYBE read-once
export const iconAlone = () => <Badge icon={<Avatar fallback="ML" aria-hidden="true" />} />; // MAYBE read-once
// A neighbour's words are not this part's name (#395).
export const neighbourItem = () => (
  <ShellNav label="Main">
    <ShellBrand name="Harbour" />
    <ShellNavItem href="/people/1" icon={<Avatar fallback="ML" aria-hidden="true" />} /> {/* MAYBE read-once */}
    <ShellNavItem href="/tasks" icon={<svg aria-hidden="true" />}>Mara Lindholm</ShellNavItem>
  </ShellNav>
);
export const neighbourBadge = () => (
  <div>
    <Badge icon={<Avatar fallback="ML" aria-hidden="true" />} /> {/* MAYBE read-once */}
    <Badge>Mara Lindholm</Badge>
  </div>
);
export const brandNoName = () => (
  <ShellNav label="Main">
    <ShellBrand name="" logo={<Avatar fallback="HR" aria-hidden="true" />} /> {/* MAYBE read-once */}
    <ShellNavItem href="/tasks" icon={<svg aria-hidden="true" />}>Harbour Records</ShellNavItem>
  </ShellNav>
);
// The name and the picture are each there only sometimes (the review of #433).
export const neverTogether = ({ ok }: { ok: boolean }) => (
  <ShellBrand name={ok ? "Harbour" : ""} logo={ok ? <svg /> : <Avatar fallback="ML" aria-hidden="true" />} /> /* MAYBE read-once */
);
export const nameSometimes = ({ ok }: { ok: boolean }) => (
  <ShellBrand name={ok ? "Mara Lindholm" : ""} logo={<Avatar fallback="ML" aria-hidden="true" />} /> /* MAYBE read-once */
);
export const wordsSometimes = ({ ok }: { ok: boolean }) => (
  <Badge icon={<Avatar fallback="ML" aria-hidden="true" />}>{ok && "Mara Lindholm"}</Badge> /* MAYBE read-once */
);
// The part hides its icon itself, so a name on the picture is not heard: with no words, nobody is told.
export const namedButHidden = ({ ok }: { ok: boolean }) => (
  <Badge icon={ok ? <svg /> : <Avatar fallback="ML" aria-label="Mara Lindholm" />}>{ok ? "Mara Lindholm" : null}</Badge> /* MAYBE read-once */
);
// An option with no such fact is still an edge: the words of the part around it do not count.
export const bannerAction = () => (
  <Banner action={<Avatar fallback="ML" aria-hidden="true" />}> {/* MAYBE read-once */}
    Mara Lindholm
  </Banner>
);
export const inNamed = () => <Button variant="inline" aria-label="Owner: Robin Stone"><Avatar fallback="RS" /> Robin Stone</Button>; // MAYBE read-once
export function Team() {
  const [people, setPeople] = React.useState<Person[]>([]);
  React.useEffect(() => load(setPeople), []);
  return <ul>{people.map((p) => <li key={p.id}><Avatar fallback={initials(p.name)} /><span>{p.name}</span></li>)}</ul>; // FAULT read-once
}

// ---- progress.md, rule 1
export const bareBar = () => <div><p>Upload</p><Progress value={40} /></div>; // FAULT bar-has-name
export const emptyBar = () => <LoadingBar label="" />; // FAULT bar-has-name
export const bareLoad = () => <div><p>Robin Stone</p><Workload percent={95} /></div>; // FAULT bar-has-name
export const noRole = () => <Workload percent={95} aria-label="95 percent of capacity" />; // FAULT bar-has-name
export const someBar = ({ name }: { name?: string }) => <Progress value={40} aria-label={name ? `${name}: 40 percent` : undefined} />; // MAYBE bar-has-name

export const unused = [PeoplePicker, Switch];
