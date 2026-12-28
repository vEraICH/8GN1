// The right shells and trails beside `broken-shell.tsx`. The verifier must say nothing here.
import * as React from "react";
import { Breadcrumb, Breadcrumbs, Button, Shell, ShellActions, ShellBar, ShellBrand, ShellMain, ShellNav, ShellNavGroup, ShellNavItem } from "@8gn1/ui";
import { SaveButton, places, trail, usePath, type Place } from "./elsewhere";

const icon = <svg aria-hidden="true" />;

export const whole = () => (
  <Shell>
    <ShellNav label="Main">
      <ShellBrand name="Harbour" />
      <ShellNavGroup label="Work">
        <ShellNavItem href="/tasks" icon={icon} current>Tasks</ShellNavItem>
        <ShellNavItem href="/projects" icon={icon}>Open projects</ShellNavItem>
      </ShellNavGroup>
    </ShellNav>
    <ShellBar>
      <Breadcrumbs>
        <Breadcrumb href="/projects">Projects</Breadcrumb>
        <Breadcrumb current>Tasks</Breadcrumb>
      </Breadcrumbs>
      <ShellActions>
        <Button variant="ghost">Share</Button>
        <Button variant="secondary">Export</Button>
        <Button variant="primary">New task</Button>
      </ShellActions>
    </ShellBar>
    <ShellMain>
      <h2>Open</h2>
    </ShellMain>
  </Shell>
);

// No navigation: one job.
export const oneJob = () => (
  <Shell>
    <ShellBar>
      <Breadcrumbs>
        <Breadcrumb current>Sign in</Breadcrumb>
      </Breadcrumbs>
    </ShellBar>
    <ShellMain>Form</ShellMain>
  </Shell>
);

// Places and the trail come from lists, and which is current is known only when the app runs.
export function FromLists() {
  const path = usePath();
  return (
    <Shell>
      <ShellNav label="Main">
        <ShellBrand name="Harbour" />
        {places.map((p: Place) => (
          <ShellNavItem key={p.href} href={p.href} icon={p.icon} current={p.href === path}>
            {p.name}
          </ShellNavItem>
        ))}
      </ShellNav>
      <ShellBar>
        <Breadcrumbs>
          {trail.map((t, i) => (
            <Breadcrumb key={t.href} href={i < trail.length - 1 ? t.href : undefined} current={i === trail.length - 1}>
              {t.name}
            </Breadcrumb>
          ))}
        </Breadcrumbs>
      </ShellBar>
      <ShellMain>Page</ShellMain>
    </Shell>
  );
}

// Two trails that are never on screen together.
export const oneOfTwo = ({ wide }: { wide: boolean }) =>
  wide ? (
    <Breadcrumbs>
      <Breadcrumb href="/projects">Projects</Breadcrumb>
      <Breadcrumb current>Tasks</Breadcrumb>
    </Breadcrumbs>
  ) : (
    <Breadcrumbs>
      <Breadcrumb current>Tasks</Breadcrumb>
    </Breadcrumbs>
  );

// One action, the main one, alone in the bar.
export const oneAction = () => (
  <ShellActions>
    <Button variant="primary">New task</Button>
  </ShellActions>
);
