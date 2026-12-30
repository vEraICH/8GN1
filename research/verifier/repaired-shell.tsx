// The right shells and trails beside `broken-shell.tsx`. The verifier must say nothing here.
import * as React from "react";
import {
  Breadcrumb,
  Breadcrumbs,
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Shell,
  ShellActions,
  ShellBar,
  ShellBrand,
  ShellMain,
  ShellNav,
  ShellNavGroup,
  ShellNavItem,
  ShellNavSection,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@8gn1/ui";
import Link from "next/link";
import { Route, Routes } from "react-router-dom";
import { AppNav, ErrorBoundary, Markdown, Trail, places, trail, usePath, useProject, type Place } from "./elsewhere";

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

// ---- From the review of #434: right screens, written in common ways.

// A layout whose navigation and trail are components of the client's, and whose page comes from outside.
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Shell>
      <AppNav />
      <ShellBar>
        <Trail />
      </ShellBar>
      <ShellMain>{children}</ShellMain>
    </Shell>
  );
}

// Pages in a router: one is on screen at a time, each with its own bar, main and trail.
const Today = () => (
  <>
    <ShellBar><Breadcrumbs><Breadcrumb current>Today</Breadcrumb></Breadcrumbs></ShellBar>
    <ShellMain>Today</ShellMain>
  </>
);
const Week = () => (
  <>
    <ShellBar><Breadcrumbs><Breadcrumb current>Week</Breadcrumb></Breadcrumbs></ShellBar>
    <ShellMain>Week</ShellMain>
  </>
);
export const routed = () => (
  <Shell>
    <ShellNav label="Main">
      <ShellBrand name="Harbour" />
    </ShellNav>
    <Routes>
      <Route path="/" element={<Today />} />
      <Route path="/week" element={<Week />} />
    </Routes>
  </Shell>
);
// A shell for when the app fails, handed to a component that shows it in place of the other.
export const withAFallback = () => (
  <ErrorBoundary fallback={<Shell><ShellBar><Breadcrumbs><Breadcrumb current>Error</Breadcrumb></Breadcrumbs></ShellBar><ShellMain>Sorry</ShellMain></Shell>}>
    <Shell>
      <ShellBar><Breadcrumbs><Breadcrumb current>Home</Breadcrumb></Breadcrumbs></ShellBar>
      <ShellMain>Home</ShellMain>
    </Shell>
  </ErrorBoundary>
);
// Sign-in or the app, by a condition: never both.
export const oneOfTwoShells = ({ user }: { user: boolean }) =>
  user ? (
    <Shell>
      <ShellNav label="Main"><ShellBrand name="Harbour" /></ShellNav>
      <ShellBar><Breadcrumbs><Breadcrumb current>Home</Breadcrumb></Breadcrumbs></ShellBar>
      <ShellMain>Home</ShellMain>
    </Shell>
  ) : (
    <Shell>
      <ShellBar><ShellBrand name="Harbour" /><Breadcrumbs><Breadcrumb current>Sign in</Breadcrumb></Breadcrumbs></ShellBar>
      <ShellMain>Form</ShellMain>
    </Shell>
  );
// A main part while it loads and when it has loaded; a text in Markdown may hold any heading.
export const loadingOrLoaded = ({ loading }: { loading: boolean }) => (
  <Shell>
    <ShellBar><Breadcrumbs><Breadcrumb current={true}>Home</Breadcrumb></Breadcrumbs></ShellBar>
    {loading ? <ShellMain>Loading</ShellMain> : <ShellMain><Markdown text="# Title" /></ShellMain>}
  </Shell>
);
// The top frame: places need no icon. A section's places need none in any frame.
export const topFrame = () => (
  <Shell nav="top">
    <ShellNav label="Main">
      <ShellBrand name="Harbour" />
      <ShellNavItem href="/a">Alpha</ShellNavItem>
    </ShellNav>
    <ShellBar><Breadcrumbs><Breadcrumb current>Alpha</Breadcrumb></Breadcrumbs></ShellBar>
    <ShellMain>Page</ShellMain>
  </Shell>
);
export const inASection = () => (
  <Shell>
    <ShellNav label="Main">
      <ShellBrand name="Harbour" />
      <ShellNavSection label="Projects" icon={icon}>
        <ShellNavItem href="/projects/active" current>Active</ShellNavItem>
        <ShellNavItem href="/projects/archive">Archive</ShellNavItem>
      </ShellNavSection>
    </ShellNav>
    <ShellBar><Breadcrumbs><Breadcrumb>Projects</Breadcrumb><Breadcrumb current>Active</Breadcrumb></Breadcrumbs></ShellBar>
    <ShellMain>Page</ShellMain>
  </Shell>
);
// A navigation in a file of its own, with the client's own links.
export function Nav() {
  const path = usePath();
  return (
    <ShellNav label="Main">
      <ShellBrand name="Harbour" asChild>
        <Link href="/">Harbour</Link>
      </ShellBrand>
      {places.map((p: Place) => (
        <ShellNavItem key={p.href} asChild icon={p.icon} current={path === p.href}>
          <Link href={p.href}>{p.name}</Link>
        </ShellNavItem>
      ))}
    </ShellNav>
  );
}
// The most ordinary trail: longer when there is a project.
export function ATrail() {
  const project = useProject();
  return (
    <Breadcrumbs>
      {project ? (
        <>
          <Breadcrumb href="/projects">Projects</Breadcrumb>
          <Breadcrumb current>{project.name}</Breadcrumb>
        </>
      ) : (
        <Breadcrumb current>Projects</Breadcrumb>
      )}
    </Breadcrumbs>
  );
}
export const notCurrentSaid = () => (
  <Breadcrumbs>
    <Breadcrumb href="/a" current={false}>Projects</Breadcrumb>
    <Breadcrumb current>Tasks</Breadcrumb>
  </Breadcrumbs>
);
// A trail in each panel of the tabs, and one in a dialog over the page: never two on screen.
export const trailsApart = () => (
  <div>
    <Tabs defaultValue="a">
      <TabsList label="Views">
        <TabsTrigger value="a">Files</TabsTrigger>
        <TabsTrigger value="b">Notes</TabsTrigger>
      </TabsList>
      <TabsContent value="a"><Breadcrumbs><Breadcrumb current>Files</Breadcrumb></Breadcrumbs></TabsContent>
      <TabsContent value="b"><Breadcrumbs><Breadcrumb current>Notes</Breadcrumb></Breadcrumbs></TabsContent>
    </Tabs>
    <Dialog>
      <DialogContent>
        <DialogHeader><DialogTitle>Move to</DialogTitle></DialogHeader>
        <Breadcrumbs><Breadcrumb current>Root</Breadcrumb></Breadcrumbs>
      </DialogContent>
    </Dialog>
  </div>
);
// Actions by a condition: three at most are drawn, and the main one is last when it is there.
export const actionsByCondition = ({ can, main }: { can: boolean; main: boolean }) => (
  <ShellActions>
    <>
      <Button variant="ghost">Share</Button>
      {can && <Button variant="secondary">Export</Button>}
    </>
    <Button variant={main ? "primary" : "secondary"}>New task</Button>
  </ShellActions>
);

// The first is current only when the second is not there.
export const oneOrTheOther = ({ project }: { project?: string }) => (
  <Breadcrumbs>
    <Breadcrumb href="/projects" current={!project}>Projects</Breadcrumb>
    {project && <Breadcrumb current>{project}</Breadcrumb>}
  </Breadcrumbs>
);

// ---- dialog.md rule 8: where a body is not asked for, or may be there unseen
declare const BerthForm: React.FC;
export const largeWithBody = () => (
  <Dialog>
    <DialogContent size="lg">
      <DialogHeader>
        <DialogTitle>The berth</DialogTitle>
      </DialogHeader>
      <DialogBody>
        <p>Depth at low water: 4 metres.</p>
      </DialogBody>
    </DialogContent>
  </Dialog>
);
export const smallWithoutBody = () => (
  <Dialog>
    <DialogContent>
      <DialogTitle>Rename the berth</DialogTitle>
      <p>One line of text.</p>
    </DialogContent>
  </Dialog>
);
export const sizeNotKnown = ({ size }: { size: "md" | "lg" }) => (
  <Dialog>
    <DialogContent size={size}>
      <DialogTitle>The berth</DialogTitle>
      <p>Depth at low water: 4 metres.</p>
    </DialogContent>
  </Dialog>
);
export const bodyMayBeInside = ({ children }: { children: React.ReactNode }) => (
  <>
    <Dialog>
      <DialogContent size="lg">
        <DialogTitle>The berth</DialogTitle>
        <BerthForm />
      </DialogContent>
    </Dialog>
    <Dialog>
      <DialogContent size="lg">
        <DialogTitle>The berth</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
    <Dialog>
      <DialogContent size="lg">
        <DialogTitle>The berth</DialogTitle>
        <form>{children}</form>
      </DialogContent>
    </Dialog>
    <Dialog>
      <DialogContent size="lg">
        <DialogTitle>The berth</DialogTitle>
        <Tabs defaultValue="a">
          <TabsContent value="a">{children}</TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  </>
);
// What stands around the dialog says nothing about what is in it: here a row of a list holds the dialog.
export const largeInARow = ({ children }: { children: React.ReactNode }) => (
  <ul>
    <li>
      <Dialog>
        <DialogContent size="lg">
          <DialogTitle>The berth</DialogTitle>
          {children}
        </DialogContent>
      </Dialog>
    </li>
  </ul>
);
