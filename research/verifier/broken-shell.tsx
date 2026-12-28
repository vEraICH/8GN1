// Breaks the rules of the shell and of the breadcrumbs on purpose: shell.md rules 1 to 7, breadcrumbs.md rules 1 and 8.
// Each fault is marked FAULT, on the line the report should point at; MAYBE marks a report that must not be certain.
import * as React from "react";
import { Breadcrumb, Breadcrumbs, Button, Shell, ShellActions, ShellBar, ShellBrand, ShellMain, ShellNav, ShellNavItem } from "@8gn1/ui";
const icon = <svg aria-hidden="true" />;
import { SaveButton } from "./elsewhere";

const Trail = () => (
  <Breadcrumbs>
    <Breadcrumb current>Tasks</Breadcrumb>
  </Breadcrumbs>
);
const Nav = () => (
  <ShellNav label="Main">
    <ShellBrand name="Harbour" />
    <ShellNavItem href="/tasks" icon={icon} current>Tasks</ShellNavItem>
  </ShellNav>
);

// ---- shell.md rule 1: one bar, one main, at most one navigation.
export const noBar = () => (
  <Shell> {/* FAULT component-composition */}
    <ShellMain>Page</ShellMain>
  </Shell>
);
// A component of the client's stands in it: the bar may be inside that.
export const noBarPerhaps = () => (
  <Shell> {/* MAYBE component-composition */}
    <SaveButton />
    <ShellMain>Page</ShellMain>
  </Shell>
);
export const twoMains = () => (
  <Shell>
    <ShellBar><Trail /></ShellBar>
    <ShellMain>Page</ShellMain>
    <ShellMain>Another</ShellMain> {/* FAULT component-composition */}
  </Shell>
);
export const twoNavs = () => (
  <Shell> {/* FAULT component-composition */}
    <ShellNav label="Main"><ShellBrand name="Harbour" /></ShellNav>
    <ShellNav label="More"><ShellBrand name="Harbour" /></ShellNav>
    <ShellBar><Trail /></ShellBar>
    <ShellMain>Page</ShellMain>
  </Shell>
);
export const twoShells = () => (
  <div>
    <Shell><ShellBar><Trail /></ShellBar><ShellMain>Page</ShellMain></Shell>
    <Shell><ShellBar><Breadcrumbs><Breadcrumb current>Other</Breadcrumb></Breadcrumbs></ShellBar><ShellMain>Page</ShellMain></Shell> {/* FAULT component-composition FAULT component-composition */}
  </div>
);

// ---- shell.md rule 2: one brand, in the navigation.
export const noBrand = () => (
  <Shell>
    <ShellNav label="Main"> {/* FAULT component-composition */}
      <ShellNavItem href="/tasks" icon={icon}>Tasks</ShellNavItem>
    </ShellNav>
    <ShellBar><Trail /></ShellBar>
    <ShellMain>Page</ShellMain>
  </Shell>
);
export const twoBrands = () => (
  <Shell>
    <ShellNav label="Main">
      <ShellBrand name="Harbour" />
      <ShellBrand name="Records" /> {/* FAULT component-composition */}
    </ShellNav>
    <ShellBar><Trail /></ShellBar>
    <ShellMain>Page</ShellMain>
  </Shell>
);

// ---- shell.md rule 3: every place has an icon. rule 4: a name of one or two words. rule 5: one current.
export const places = () => (
  <Shell>
    <ShellNav label="Main"> {/* FAULT component-composition */}
      <ShellBrand name="Harbour" />
      <ShellNavItem href="/tasks">Tasks</ShellNavItem> {/* FAULT component-composition */}
      <ShellNavItem href="/all" icon={icon}>All the open projects</ShellNavItem> {/* FAULT short-labels */}
      <ShellNavItem href="/a" icon={icon} current>Active</ShellNavItem>
      <ShellNavItem href="/b" icon={icon} current>Archive</ShellNavItem>
    </ShellNav>
    <ShellBar><Trail /></ShellBar>
    <ShellMain>Page</ShellMain>
  </Shell>
);

// ---- shell.md rule 6: no level 1 heading in the page.
export const ownTitle = () => (
  <Shell>
    <ShellBar><Trail /></ShellBar>
    <ShellMain>
      <h1>Tasks</h1> {/* FAULT component-composition */}
      <div role="heading" aria-level={1}>Tasks again</div> {/* FAULT component-composition */}
      <h2>Open</h2>
    </ShellMain>
  </Shell>
);

// ---- shell.md rule 7: at most three actions, at most one primary, the last one; and plain Buttons.
export const actions = () => (
  <Shell>
    <ShellBar>
      <Trail />
      <ShellActions> {/* FAULT component-composition */}
        <Button variant="primary">New task</Button> {/* FAULT component-composition */}
        <Button variant="secondary">Share</Button>
        <Button variant="secondary">Export</Button>
        <Button variant="ghost">Print</Button>
      </ShellActions>
    </ShellBar>
    <ShellMain>Page</ShellMain>
  </Shell>
);
// Two main actions: the rule of the page holds it, wherever they stand. A Button is the main one unless it says otherwise.
export const twoPrimary = () => (
  <ShellActions>
    <Button variant="primary">Save</Button> {/* FAULT component-composition */}
    <Button>Send</Button> {/* FAULT one-main-action */}
  </ShellActions>
);
export const notButtons = () => (
  <ShellActions>
    <SaveButton /> {/* MAYBE component-composition */}
    <a href="/help">Help</a> {/* MAYBE component-composition */}
    <Button variant="primary">New task</Button>
  </ShellActions>
);

// ---- breadcrumbs.md rule 1: the last name is this page, only it is current, and it is no link. rule 8: one trail.
export const noCurrent = () => (
  <Breadcrumbs> {/* FAULT component-composition */}
    <Breadcrumb href="/projects">Projects</Breadcrumb>
    <Breadcrumb href="/projects/7">Harbour redesign</Breadcrumb>
  </Breadcrumbs>
);
export const currentFirst = () => (
  <Breadcrumbs>
    <Breadcrumb current>Projects</Breadcrumb> {/* FAULT component-composition */}
    <Breadcrumb href="/projects/7">Harbour redesign</Breadcrumb>
  </Breadcrumbs>
);
export const twoCurrent = () => (
  <Breadcrumbs>
    <Breadcrumb current>Projects</Breadcrumb> {/* FAULT component-composition */}
    <Breadcrumb current>Harbour redesign</Breadcrumb> {/* FAULT component-composition */}
  </Breadcrumbs>
);
export const currentIsALink = () => (
  <Breadcrumbs>
    <Breadcrumb href="/projects">Projects</Breadcrumb>
    <Breadcrumb href="/projects/7" current>Harbour redesign</Breadcrumb> {/* FAULT component-composition */}
  </Breadcrumbs>
);
export const twoTrails = () => (
  <div>
    <Trail />
    <Breadcrumbs><Breadcrumb current>Tasks</Breadcrumb></Breadcrumbs> {/* FAULT component-composition */}
  </div>
);
