// Breaks the rules of the shell and of the breadcrumbs on purpose: shell.md rules 1 to 7, breadcrumbs.md rules 1 and 8.
// Each fault is marked FAULT, on the line the report should point at; MAYBE marks a report that must not be certain.
import * as React from "react";
import {
  Breadcrumb,
  Breadcrumbs,
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Shell,
  ShellActions,
  ShellBar,
  ShellBrand,
  ShellMain,
  ShellNav,
  ShellNavItem,
} from "@8gn1/ui";
import { Home, List } from "lucide-react";
import { Outlet } from "react-router-dom";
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
// A component of the client's stands in it: the bar may be inside that, so nothing is said.
export const noBarPerhaps = () => (
  <Shell>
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
  <Shell> {/* FAULT component-composition */}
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

// ---- shell.md rules 7 and 8: at most three actions, at most one primary, the last one; and plain Buttons.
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

// ---- From the review of #434. Icons from a library do not blur a fault: these stay certain.
export const libraryIcons = () => (
  <Shell>
    <ShellNav label="Main"> {/* FAULT component-composition */}
      <ShellNavItem href="/" icon={<Home />}>Today</ShellNavItem>
      <ShellNavItem href="/list" icon={<List />} current>List</ShellNavItem>
      <ShellNavItem href="/more" icon={<List />} current>More</ShellNavItem>
    </ShellNav>
    <ShellBar><Trail /></ShellBar>
    <ShellMain>Page</ShellMain>
  </Shell>
);
// A navigation in a file of its own is held to its own composition. Which frame it stands in, nothing here says.
export const navAlone = () => (
  <ShellNav label="Main"> {/* FAULT component-composition */}
    <ShellNavItem href="/" icon={icon} current>Today</ShellNavItem>
    <ShellNavItem href="/list" icon={icon} current>List</ShellNavItem>
    <ShellNavItem href="/help">Help</ShellNavItem> {/* MAYBE component-composition */}
  </ShellNav>
);
// A brand in the navigation and one in the bar.
export const brandTwice = () => (
  <Shell> {/* FAULT component-composition */}
    <ShellNav label="Main"><ShellBrand name="Harbour" /></ShellNav>
    <ShellBar><ShellBrand name="Harbour" /><Trail /></ShellBar>
    <ShellMain>Page</ShellMain>
  </Shell>
);
// Four certain actions, and one more by a condition.
export const fourAndPerhapsFive = ({ admin }: { admin: boolean }) => (
  <ShellActions> {/* FAULT component-composition */}
    <Button variant="ghost">Share</Button>
    <Button variant="ghost">Export</Button>
    <Button variant="ghost">Print</Button>
    <Button variant="ghost">Copy</Button>
    {admin && <Button variant="secondary">Lock</Button>}
  </ShellActions>
);
// The main action is drawn only sometimes, and then it is not the last.
export const mainFirstSometimes = ({ can }: { can: boolean }) => (
  <ShellActions>
    {can ? <Button variant="primary">New task</Button> : null} {/* FAULT component-composition */}
    <Button variant="secondary">Share</Button>
  </ShellActions>
);
// A dialog opened from the bar: its own Cancel and Create are not actions of the bar. Only the dialog itself is said.
export const dialogInTheBar = () => (
  <ShellActions>
    <Button variant="secondary">Share</Button>
    <Dialog> {/* MAYBE component-composition */}
      <DialogTrigger asChild>
        <Button variant="primary">New task</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New task</DialogTitle>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost">Cancel</Button>
          <Button variant="primary">Create</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </ShellActions>
);
// The pages come through a router's outlet: the bar and the main may be in there. shell.md rule 1 asks for the shell
// around the routes, so this is the recommended way and nothing is said.
export const layoutRoute = () => (
  <Shell>
    <ShellNav label="Main"><ShellBrand name="Harbour" /></ShellNav>
    <Outlet />
  </Shell>
);
// Whether the current name is a link is known only when the app runs.
export const perhapsALink = ({ href }: { href?: string }) => (
  <Breadcrumbs>
    <Breadcrumb href="/projects">Projects</Breadcrumb>
    <Breadcrumb href={href} current>Tasks</Breadcrumb> {/* MAYBE component-composition */}
  </Breadcrumbs>
);
// Two trails, each by a condition of its own: nothing says they are not on screen together.
export const perhapsTwoTrails = ({ a, b }: { a: boolean; b: boolean }) => (
  <div>
    {a && <Breadcrumbs><Breadcrumb current>Tasks</Breadcrumb></Breadcrumbs>}
    {b && <Breadcrumbs><Breadcrumb current>Notes</Breadcrumb></Breadcrumbs>} {/* MAYBE component-composition */}
  </div>
);

// ---- Shells and pages written inside a component that was not read: nothing says that both show what
// is in them, so a second one is never certain.
declare const SignedIn: React.FC<{ children: React.ReactNode }>;
declare const SignedOut: React.FC<{ children: React.ReactNode }>;
declare const Switch: React.FC<{ children: React.ReactNode }>;
declare const Route: React.FC<{ path: string; children: React.ReactNode }>;
export const signedInOrOut = () => (
  <>
    <SignedIn>
      <Shell>
        <ShellBar><Breadcrumbs><Breadcrumb current>Tasks</Breadcrumb></Breadcrumbs></ShellBar>
        <ShellMain>Tasks</ShellMain>
      </Shell>
    </SignedIn>
    <SignedOut>
      <Shell> {/* MAYBE component-composition */}
        <ShellBar><Breadcrumbs><Breadcrumb current>Sign in</Breadcrumb></Breadcrumbs></ShellBar> {/* MAYBE component-composition */}
        <ShellMain>Sign in</ShellMain>
      </Shell>
    </SignedOut>
  </>
);
export const pagesInRoutes = () => (
  <Shell>
    <Switch>
      <Route path="/today">
        <ShellBar><Breadcrumbs><Breadcrumb current>Today</Breadcrumb></Breadcrumbs></ShellBar>
        <ShellMain>Today</ShellMain>
      </Route>
      <Route path="/tasks">
        <ShellBar><Breadcrumbs><Breadcrumb current>Tasks</Breadcrumb></Breadcrumbs></ShellBar> {/* MAYBE component-composition */}
        <ShellMain>Tasks</ShellMain> {/* MAYBE component-composition */}
      </Route>
    </Switch>
  </Shell>
);
// "Home" is the current one only when the list after it is empty.
export const homeAndAList = ({ segments }: { segments: { href: string; name: string }[] }) => (
  <Breadcrumbs>
    <Breadcrumb href="/" current={segments.length === 0}>Home</Breadcrumb> {/* MAYBE component-composition */}
    {segments.map((s, i) => (
      <Breadcrumb key={s.href} href={s.href} current={i === segments.length - 1}>{s.name}</Breadcrumb>
    ))}
  </Breadcrumbs>
);

// ---- dialog.md rule 8: a large dialog has a body. It may be right without one, so it is never certain.
export const largeWithoutBody = () => (
  <Dialog>
    <DialogContent size="lg"> {/* MAYBE component-composition */}
      <DialogHeader>
        <DialogTitle>The berth</DialogTitle>
      </DialogHeader>
      <p>Depth at low water: 4 metres.</p>
    </DialogContent>
  </Dialog>
);
// The ordinary record: its texts are known when the app runs. A text in a title, a paragraph or a field is no body.
export const largeWithoutBodyFromData = ({ berth, onMove }: { berth: { name: string; depth: string; owner: string; ships: string[] }; onMove: () => void }) => (
  <Dialog>
    <DialogContent size="lg"> {/* MAYBE component-composition */}
      <DialogHeader>
        <DialogTitle>{berth.name}</DialogTitle>
      </DialogHeader>
      <p>{berth.depth}</p>
      <ul>
        {berth.ships.map((ship) => (
          <li key={ship}>{ship}</li>
        ))}
      </ul>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="secondary" onClick={onMove}>
            Move
          </Button>
        </PopoverTrigger>
        <PopoverContent>{berth.owner}</PopoverContent>
      </Popover>
    </DialogContent>
  </Dialog>
);
// A body in a second dialog inside the large one is that dialog's, not this one's.
export const largeWithABodyInAnother = () => (
  <Dialog>
    <DialogContent size="lg"> {/* MAYBE component-composition */}
      <DialogTitle>The berth</DialogTitle>
      <p>Depth at low water: 4 metres.</p>
      <Dialog>
        <DialogContent>
          <DialogTitle>Rename the berth</DialogTitle>
          <DialogBody>
            <p>One line of text.</p>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </DialogContent>
  </Dialog>
);
