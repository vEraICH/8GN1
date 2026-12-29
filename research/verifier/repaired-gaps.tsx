// Right code that the verifier once reported (issues #436 and #437). Nothing here may be reported.
import * as React from "react";
import { Avatar, Badge, Banner, Button, Dialog, DialogClose, DialogContent, DialogFooter, DialogTitle, EmptyState, Field, ShellBrand, ShellNav, ShellNavFooter, ShellNavGroup, ShellNavItem } from "@8gn1/ui";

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
      <p>Read only.</p>
      <DialogFooter>
        <DialogClose asChild>
          <Button>Done</Button>
        </DialogClose>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

export const unused = [React];
