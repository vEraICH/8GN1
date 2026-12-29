// broken-six.tsx put right, and right code that looks like a fault. Nothing here may be reported.
// Written with it, from the instruction files, before any answer or screen was read.
import * as React from "react";
import { Avatar, Badge, Banner, Button, DateField, Dialog, DialogClose, DialogContent, DialogFooter, DialogTitle, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, Field, Input, LoadingBar, PeoplePicker, Progress, SegmentedButton, SegmentedControl, Select, ShellBrand, ShellNav, ShellNavItem, Switch, Workload, initials } from "@8gn1/ui";
import { day, load, type Person } from "./elsewhere";

// ---- input.md, rule 5
const STATES = { open: "Open", doing: "In progress", done: "Done" };
export const states = () => <Select aria-label="State">{Object.entries(STATES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>;
export const fifteen = () => <Select aria-label="Size">{Array.from({ length: 15 }, (_, i) => <option key={i}>{i + 1}</option>)}</Select>;
export const eitherList = ({ on }: { on: boolean }) => <Select aria-label="Size">{on ? Array.from({ length: 12 }, (_, i) => <option key={i}>{i}</option>) : Array.from({ length: 10 }, (_, i) => <option key={i}>{i}</option>)}</Select>;
export const time = () => <Field htmlFor="start" label="Start"><Input id="start" type="time" /></Field>;
export const someStates = () => <Select aria-label="State">{Object.keys(STATES).filter((s) => s !== "done").map((s) => <option key={s}>{s}</option>)}</Select>;

/** Added after the answers were read, with a fix to the reader: a state that nothing can set stays as it was. */
const week = () => Array.from({ length: 7 }, (_, i) => new Date(2026, 0, 5 + i));
export function Days() {
  const [days] = React.useState(week);
  return <Select aria-label="Day">{days.map((d, i) => <option key={i}>{day(d.toISOString())}</option>)}</Select>;
}

// ---- dialog.md, rule 2
export const right = () => (
  <Dialog><DialogContent><DialogTitle>Rename</DialogTitle><Input aria-label="Name" />
    <DialogFooter>
      <DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose>
      <Button type="submit">Save</Button>
    </DialogFooter>
  </DialogContent></Dialog>
);
export const rightDelete = () => (
  <Dialog><DialogContent><DialogTitle>Delete</DialogTitle>
    <DialogFooter><Button variant="ghost">Cancel</Button><Button variant="destructive">Delete</Button></DialogFooter>
  </DialogContent></Dialog>
);
export const threeActions = () => (
  <Dialog><DialogContent><DialogTitle>Edit</DialogTitle>
    <DialogFooter><Button variant="destructive">Delete</Button><Button variant="ghost">Cancel</Button><Button>Save</Button></DialogFooter>
  </DialogContent></Dialog>
);
export const onlyClose = () => (
  <Dialog><DialogContent><DialogTitle>Details</DialogTitle>
    <DialogFooter><DialogClose asChild><Button variant="ghost">Close</Button></DialogClose></DialogFooter>
  </DialogContent></Dialog>
);
export const twoSteps = ({ last }: { last: boolean }) => (
  <Dialog><DialogContent><DialogTitle>Set up</DialogTitle>
    <DialogFooter>{last ? <><Button variant="ghost">Cancel</Button><Button>Finish</Button></> : <><Button variant="ghost">Cancel</Button><Button>Next</Button></>}</DialogFooter>
  </DialogContent></Dialog>
);

// ---- segmented.md, rule 3
export const shortLabels = ({ n }: { n: number }) => (
  <SegmentedControl aria-label="Range">
    <SegmentedButton active>This week</SegmentedButton>
    <SegmentedButton>30 days</SegmentedButton>
    <SegmentedButton>In progress ({n})</SegmentedButton>
    <SegmentedButton>In progress <span>12</span></SegmentedButton>
    <SegmentedButton>All<span className="sr-only"> of the projects</span></SegmentedButton>
  </SegmentedControl>
);

// ---- input.md, rule 9
export const named = () => <Field label="Owner" orientation="horizontal"><Button variant="inline" aria-label="Owner: Robin Stone">Robin Stone</Button></Field>;
export const dateNamed = ({ due }: { due: string }) => <Field label="Due date" orientation="horizontal"><DateField inline label={due ? `Due: ${day(due)}` : "Due: no date"} value={due} onValueChange={() => {}} format={day} /></Field>;
export const nativeNamed = ({ s }: { s: string }) => <Field label="Status" orientation="horizontal"><Select aria-label={`Status: ${s}`} value={s}><option>Open</option></Select></Field>;
export const plainText = () => <Field label="Created" orientation="horizontal">3 March</Field>;
export const besideText = () => <Field label="Link" orientation="horizontal"><span>example.com</span><Button variant="ghost" size="sm">Copy</Button></Field>;
export const switchNamed = ({ on }: { on: boolean }) => <Field label="Private" orientation="horizontal"><Switch label={`Private: ${on ? "on" : "off"}`} checked={on} onCheckedChange={() => {}} /></Field>;
export const picker = ({ owner }: { owner: string }) => (
  <Field label="Owner" orientation="horizontal">
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button variant="ghost" aria-label={`Owner: ${owner}`}>{owner}</Button></DropdownMenuTrigger>
      <DropdownMenuContent><DropdownMenuItem>Robin Stone</DropdownMenuItem></DropdownMenuContent>
    </DropdownMenu>
  </Field>
);
function Row({ name, value }: { name: string; value: string }) {
  return <Field label={name} orientation="horizontal"><Button variant="inline" aria-label={`${name}: ${value}`}>{value}</Button></Field>;
}
export const throughRow = ({ value }: { value: string }) => <Row name="Status" value={value} />;

// ---- avatar.md, rule 3
export const once = () => <span className="flex"><Avatar fallback={initials("Robin Stone")} aria-hidden /> Robin Stone</span>;
export const onceTrue = ({ p }: { p: Person }) => <span className="flex"><Avatar src={p.photo} alt="" aria-hidden="true" fallback={initials(p.name)} />{p.name}</span>;
export const onceAround = () => <div><span aria-hidden="true"><Avatar fallback="RS" /></span><p>Robin Stone</p></div>;
export const agentHidden = () => <span className="flex"><Avatar kind="agent" fallback="AI" aria-hidden /> Review agent</span>;
export const aloneNamed = () => <div><Avatar fallback="RS" aria-label="Robin Stone" /></div>;
export const alonePicture = ({ p }: { p: Person }) => <div><Avatar src={p.photo} alt={p.name} fallback={initials(p.name)} /></div>;
export const iconOnce = () => <Badge icon={<Avatar fallback="ML" aria-hidden="true" />}>Mara Lindholm</Badge>;
// The part hides its icon itself: a picture with a name of its own is not read twice there.
export const iconWithAName = () => <Badge icon={<Avatar fallback="ML" />}>Mara Lindholm</Badge>;
export const logoWithAName = () => <ShellBrand name="Mara Lindholm" logo={<Avatar fallback="ML" aria-label="Mara Lindholm" />} />;
// Other words than the name beside a hidden picture: it cannot be told, and it is not a fault.
export const otherWords = () => <Badge icon={<Avatar fallback="ML" aria-hidden="true" />}>Three people</Badge>;
// Names that are known only when the app runs.
export const fromData = ({ p }: { p: { name: string; initials: string } }) => (
  <ShellNavItem href="/me" icon={<Avatar fallback={p.initials} aria-hidden="true" />}>
    {p.name}
  </ShellNavItem>
);
export const placeWithAPerson = () => (
  <ShellNavItem href="/me" icon={<Avatar fallback="ML" aria-hidden="true" />}>
    Mara Lindholm
  </ShellNavItem>
);
export const brandNamed = () => (
  <ShellNav label="Main">
    <ShellBrand name="Harbour Records" logo={<Avatar fallback="HR" aria-hidden="true" />} />
  </ShellNav>
);
export const inNamed = () => <Button variant="inline" aria-label="Owner: Robin Stone"><Avatar fallback="RS" aria-hidden /> Robin Stone</Button>;
export function Team() {
  const [people, setPeople] = React.useState<Person[]>([]);
  React.useEffect(() => load(setPeople), []);
  return <ul>{people.map((p) => <li key={p.id}><Avatar fallback={initials(p.name)} aria-hidden /><span>{p.name}</span></li>)}</ul>;
}

// ---- progress.md, rule 1
export const bar = ({ n }: { n: number }) => <div><p>Upload</p><Progress value={n} aria-label={`Upload, ${n} percent`} /></div>;
export const pointed = () => <div><p id="up">Upload</p><Progress value={40} aria-labelledby="up" /></div>;
export const loading = () => <div><LoadingBar /><LoadingBar label="Loading tasks" /></div>;
export const drawn = () => <Workload percent={95} role="img" aria-label="95 percent of capacity" />;
export const numberBeside = ({ load, room }: { load: number; room: number }) => <div><span>{load} of {room} hours</span><div><Workload percent={(load / room) * 100} /></div></div>;

export const unused = [PeoplePicker];
