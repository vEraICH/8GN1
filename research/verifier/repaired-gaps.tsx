// Right code that the verifier once reported (issues #436 and #437). Nothing here may be reported.
import * as React from "react";
import { Avatar, Badge, Banner, EmptyState, Field, ShellBrand, ShellNav, ShellNavFooter, ShellNavGroup, ShellNavItem } from "@8gn1/ui";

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

export const unused = [React];
