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
