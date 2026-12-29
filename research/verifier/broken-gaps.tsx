// Faults the verifier once let through or called by the wrong name (issues #436 and #437), planted on purpose.
// Each fault is marked FAULT, on the line the report should point at; MAYBE marks a report that must not be certain.
// The whole library is taken under one name here, so that this way of writing it is read too.
import * as UI from "@8gn1/ui";

// ---- shell.md, rule 4: a place has one or two words
export const places = ({ me }: { me: { name: string } }) => (
  <UI.ShellNav label="Main">
    <UI.ShellBrand name="Harbour" />
    <UI.ShellNavGroup>
      <UI.ShellNavItem href="/terms" icon={<svg aria-hidden="true" />}>Terms&nbsp;of use</UI.ShellNavItem> {/* FAULT short-labels */}
      <UI.ShellNavItem href="/plans" icon={<svg aria-hidden="true" />}>Plans &#38; billing &#x26; more</UI.ShellNavItem> {/* FAULT short-labels */}
      <UI.ShellNavItem href="/inbox" icon={<svg aria-hidden="true" />}>Inbox of mine <UI.Badge>12</UI.Badge></UI.ShellNavItem> {/* FAULT short-labels */}
    </UI.ShellNavGroup>
    <UI.ShellNavFooter>
      {/* A long name at the foot may be a name somebody has. */}
      <UI.ShellNavItem href="/me" icon={<svg aria-hidden="true" />}>Mara Lindholm Berg</UI.ShellNavItem> {/* MAYBE short-labels */}
      <UI.ShellNavItem href="/you" icon={<svg aria-hidden="true" />}>{me.name}</UI.ShellNavItem>
    </UI.ShellNavFooter>
  </UI.ShellNav>
);

// ---- breadcrumbs.md, rules 1 and 8: a screen has one trail
export const trailInRows = ({ rows }: { rows: { id: string; name: string }[] }) => (
  <ul>
    {rows.map((row) => (
      <li key={row.id}>
        <UI.Breadcrumbs> {/* MAYBE component-composition */}
          <UI.Breadcrumb href="/tasks">Tasks</UI.Breadcrumb>
          <UI.Breadcrumb current>{row.name}</UI.Breadcrumb>
        </UI.Breadcrumbs>
      </li>
    ))}
  </ul>
);

// ---- avatar.md, rule 3: hidden, and nobody is told who it is
// Words in another option of the part are not its name.
export const wordsInBadge = () => <UI.ShellNavItem href="/a" icon={<UI.Avatar fallback="ML" aria-hidden="true" />} badge={<UI.Badge>New</UI.Badge>} />; // MAYBE read-once
// The part's words are hidden too.
export const hiddenWords = () => <UI.ShellNavItem href="/a" icon={<UI.Avatar fallback="ML" aria-hidden="true" />}><span aria-hidden="true">Mara Lindholm</span></UI.ShellNavItem>; // MAYBE read-once
// A picture in an option the part does not hide is read, and it has no name.
export const pictureAsBadge = () => <UI.ShellNavItem href="/t" icon={<svg aria-hidden="true" />} badge={<UI.Avatar fallback="ML" />}>Tasks</UI.ShellNavItem>; // FAULT read-once

// ---- A walk through data that is written out here is followed to its end, so what it gives is known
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
// Two of the four are current: the last one, and the one before it.
export const walkedTwoCurrent = () => (
  <UI.Breadcrumbs>
    {allOf(MENU).map((place) => (
      <UI.Breadcrumb key={place.name} current={place.name === "Week" || place.name === "Quarter"}> {/* FAULT component-composition */}
        {place.name}
      </UI.Breadcrumb>
    ))}
  </UI.Breadcrumbs>
);

// ---- dialog.md, rule 2: a single button that does something and closes has no Cancel before it
export const deleteAlone = ({ remove }: { remove: () => void }) => (
  <UI.Dialog>
    <UI.DialogContent>
      <UI.DialogTitle>Delete the note?</UI.DialogTitle>
      <UI.DialogFooter>
        <UI.DialogClose asChild>
          <UI.Button onClick={remove}>Delete</UI.Button> {/* MAYBE main-action-last */}
        </UI.DialogClose>
      </UI.DialogFooter>
    </UI.DialogContent>
  </UI.Dialog>
);

// ---- A picture that is read, in one link, and its name in the next: it is read twice, and that is certain
import { Link } from "react-router-dom";
export const readTwiceInTwoLinks = () => (
  <li>
    <Link to="/m"><UI.Avatar fallback="ML" alt="Mara Lindholm" /></Link> <Link to="/m">Mara Lindholm</Link> {/* FAULT read-once */}
  </li>
);
