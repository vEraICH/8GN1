// Right code that the verifier once reported (issues #436 and #437). Nothing here may be reported.
import * as React from "react";
import { Avatar, Badge, Banner, Breadcrumb, Breadcrumbs, Button, Dialog, DialogBody, DialogClose, DialogContent, DialogFooter, DialogTitle, EmptyState, Field, Input, ShellBrand, ShellNav, ShellNavFooter, ShellNavGroup, ShellNavItem, Tabs, TabsContent } from "@8gn1/ui";
import { MarkdownEditor } from "@8gn1/plugin-markdown";
import * as Theirs from "other-ui";
import { Link, Route, Routes } from "react-router-dom";

// ---- shell.md, rule 4: "&" is not a word, and a count beside the label is not the label
export const places = ({ me }: { me: { name: string } }) => (
  <ShellNav label="Main">
    <ShellBrand name="Harbour" />
    <ShellNavGroup>
      <ShellNavItem href="/plans" icon={<svg aria-hidden="true" />}>Plans &amp; billing</ShellNavItem>
      <ShellNavItem href="/rules" icon={<svg aria-hidden="true" />}>Rules & roles</ShellNavItem>
      <ShellNavItem href="/inbox" icon={<svg aria-hidden="true" />}>Inbox <Badge>12 new</Badge></ShellNavItem>
    </ShellNavGroup>
    <ShellNavFooter>
      <ShellNavItem href="/me" icon={<svg aria-hidden="true" />}>{me.name}</ShellNavItem>
    </ShellNavFooter>
  </ShellNav>
);

// ---- avatar.md, rule 3: hidden, and the name is there
export const bannerTitle = () => <Banner title="Mara Lindholm" icon={<Avatar fallback="ML" aria-hidden="true" />} />;
export const emptyTitle = () => <EmptyState title="Mara Lindholm" icon={<Avatar fallback="ML" aria-hidden="true" />} />;
export const namedPlace = () => <ShellNavItem href="/a" aria-label="Mara Lindholm" icon={<Avatar fallback="ML" aria-hidden="true" />} />;
export const handedOn = ({ brand }: { brand: { name: string } }) => <ShellBrand {...brand} logo={<Avatar fallback="ML" aria-hidden="true" />} />;
export const manyIcons = ({ people }: { people: { id: string; initials: string }[] }) => (
  <ShellNavItem href="/team" icon={people.map((p) => <Avatar key={p.id} fallback={p.initials} aria-hidden="true" />)}>Team</ShellNavItem>
);
export const inField = () => <Field label="Mara Lindholm" orientation="horizontal"><Avatar fallback="ML" aria-hidden="true" /></Field>;

// Other words take the name's place when there is none: there are always words.
export const orWords = ({ ok }: { ok: boolean }) => <ShellNavItem href="/me" icon={<Avatar fallback="ML" aria-hidden="true" />}>{ok ? "Mara Lindholm" : "Not assigned"}</ShellNavItem>;
export const orAccount = ({ p }: { p: { name?: string } }) => <ShellNavItem href="/me" icon={<Avatar fallback="ML" aria-hidden="true" />}>{p.name || "Your account"}</ShellNavItem>;
export const orBrand = ({ ok }: { ok: boolean }) => <ShellBrand name={ok ? "Mara Lindholm" : "Harbour"} logo={<Avatar fallback="ML" aria-hidden="true" />} />;
export const orCaption = ({ ok }: { ok: boolean }) => <Field label={ok ? "Mara Lindholm" : "Nobody yet"} orientation="horizontal"><Avatar fallback="ML" aria-hidden="true" /></Field>;
// The part hides its icon, and its title says the name.
export const emptyHides = () => <EmptyState title="Mara Lindholm has no tasks" icon={<Avatar fallback="ML" />} />;
// A named picture as an icon is hidden by the part, beside the part's own words.
export const namedInBanner = () => <Banner icon={<Avatar fallback="ML" alt="Mara Lindholm" />}>Mara Lindholm is away.</Banner>;
export const namedTitle = () => <Banner title="Mara Lindholm" icon={<Avatar fallback="ML" alt="Mara Lindholm" />} />;
export const namedAsChild = () => <ShellNavItem asChild icon={<Avatar fallback="ML" alt="Mara Lindholm" />}><a href="/me">Mara Lindholm</a></ShellNavItem>;
export const namedLabel = () => <ShellNavItem href="/a" aria-label="Mara Lindholm" icon={<Avatar fallback="ML" alt="Mara Lindholm" />} />;
export const bothOrNeither = ({ ok }: { ok: boolean }) => <ShellBrand name={ok ? "Mara Lindholm" : ""} logo={ok ? <Avatar fallback="ML" aria-hidden="true" /> : null} />;

// ---- dialog.md, rule 2: a single button that only closes has nothing to cancel
export const readOnly = () => (
  <Dialog>
    <DialogContent size="lg">
      <DialogTitle>Record</DialogTitle>
      <DialogBody>
        <p>Read only.</p>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button>Done</Button>
        </DialogClose>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

// ---- What the reader does not follow any further is not known, and no reason for a certain report
// A walk through a menu of four levels that is written out here.
const MENU = [{ name: "Plans", inside: [{ name: "Year", inside: [{ name: "Quarter", inside: [{ name: "Week", inside: [] as never[] }] }] }] }];
type Place = { name: string; inside: Place[] };
function allOf(menu: Place[]) {
  const out: Place[] = [];
  const walk = (list: Place[]) =>
    list.forEach((place) => {
      out.push(place);
      walk(place.inside);
    });
  walk(menu);
  return out;
}
export const walked = () => (
  <Breadcrumbs>
    {allOf(MENU).map((place) => (
      <Breadcrumb key={place.name} current={place.name === "Week"} href={place.name === "Week" ? undefined : "/"}>
        {place.name}
      </Breadcrumb>
    ))}
  </Breadcrumbs>
);
// The same walk with something in it that is only known when the app runs.
export const walkedWith = ({ me }: { me: string }) => {
  const out: Place[] = [];
  const walk = (list: Place[], by: string) =>
    list.forEach((place) => {
      out.push(place);
      walk(place.inside, by);
    });
  walk(MENU, me);
  return (
    <Breadcrumbs>
      {out.map((place) => (
        <Breadcrumb key={place.name} current={place.name === "Week"} href={place.name === "Week" ? undefined : "/"}>
          {place.name}
        </Breadcrumb>
      ))}
    </Breadcrumbs>
  );
};

// ---- markdown-editor.md, rule 3: the title of a part is not the label of an editor in it
export const firstNote = () => <EmptyState title="No notes yet" action={<MarkdownEditor aria-label="New note" value="" onChange={() => {}} />} />;

// ---- shell.md, rule 4: every entity a browser knows
export const arrows = () => <ShellNavItem href="/a" icon={<svg aria-hidden="true" />}>Plans &rsaquo; week</ShellNavItem>;

// ---- breadcrumbs.md: one panel at a time, or one item by its place
export const panels = ({ rows }: { rows: { id: string; name: string }[] }) => (
  <Tabs defaultValue="a">
    {rows.map((row) => (
      <TabsContent key={row.id} value={row.id}>
        <Breadcrumbs>
          <Breadcrumb current>{row.name}</Breadcrumb>
        </Breadcrumbs>
      </TabsContent>
    ))}
  </Tabs>
);

// ---- avatar.md, rule 3: "false" hides nothing
export const notHidden = () => <ShellNavItem href="/a" icon={<Avatar fallback="ML" aria-hidden="true" />}><span aria-hidden="false">Mara Lindholm</span></ShellNavItem>;

// ---- Another library under one name, with parts of the same names, is not ours
export const theirs = () => (
  <div>
    <Theirs.Button>Save</Theirs.Button>
    <Theirs.Button>Send</Theirs.Button>
  </div>
);

// ---- An option is read as the browser reads it, too
export const sameId = () => (
  <div>
    <label htmlFor="terms&amp;rules">Terms</label>
    <Input id={"terms&rules"} />
  </div>
);

// ---- breadcrumbs.md: a trail in a window or a route of its own is not on this screen
export const elsewhere = ({ rows }: { rows: { id: string; name: string }[] }) => (
  <Routes>
    {rows.map((row) => (
      <Route
        key={row.id}
        path={row.id}
        element={
          <Breadcrumbs>
            <Breadcrumb current>{row.name}</Breadcrumb>
          </Breadcrumbs>
        }
      />
    ))}
  </Routes>
);
export const windows = ({ rows }: { rows: { id: string; name: string }[] }) => (
  <div>
    {rows.map((row) => (
      <Dialog key={row.id}>
        <DialogContent size="lg">
          <DialogTitle>{row.name}</DialogTitle>
          <Breadcrumbs>
            <Breadcrumb current>{row.name}</Breadcrumb>
          </Breadcrumbs>
        </DialogContent>
      </Dialog>
    ))}
  </div>
);

// ---- The second look at #458
// The picture in one link and the name in the next: a link that was not read still shows what is in it.
export const twoLinks = () => (
  <li>
    <Link to="/m"><Avatar fallback="ML" aria-hidden="true" /></Link> <Link to="/m">Mara Lindholm</Link>
  </li>
);
export const twoLinksInRows = ({ people }: { people: { id: string; initials: string; name: string }[] }) => (
  <ul>
    {people.map((p) => (
      <li key={p.id}>
        <Link to={p.id}><Avatar fallback={p.initials} aria-hidden="true" /></Link> <Link to={p.id}>{p.name}</Link>
      </li>
    ))}
  </ul>
);
// The walk fills its list through a helper, and takes along something that is only known when the app runs.
export const walkedThroughAHelper = ({ me }: { me: string }) => {
  const out: Place[] = [];
  const add = (place: Place) => {
    out.push(place);
  };
  const walk = (list: Place[], by: string) =>
    list.forEach((place) => {
      add(place);
      walk(place.inside, by);
    });
  walk(MENU, me);
  return (
    <Breadcrumbs>
      {out.map((place) => (
        <Breadcrumb key={place.name} current={place.name === "Week"}>
          {place.name}
        </Breadcrumb>
      ))}
    </Breadcrumbs>
  );
};
// A sentence in the title that holds the name says who the picture is.
export const nameInASentence = () => <Banner title="Mara Lindholm is away"><Avatar fallback="ML" aria-hidden="true" /></Banner>;
export const nameInASentenceEmpty = () => <EmptyState title="Mara Lindholm has no tasks"><Avatar fallback="ML" aria-hidden="true" /></EmptyState>;

export const unused = [React];
