import * as React from "react";
import { Avatar } from "../avatar/avatar";
import { Breadcrumb, Breadcrumbs } from "../breadcrumbs/breadcrumbs";
import { Button } from "../button/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../card/card";
import { Density } from "../density/density";
import { Field, Input } from "../input/input";
import { TooltipProvider } from "../tooltip/tooltip";
import { Shell, ShellActions, ShellBar, ShellBrand, ShellMain, ShellNav, ShellNavFooter, ShellNavGroup, ShellNavItem, ShellNavSection, ShellSplash, type ShellProps } from "./shell";

/** Invented drawings, for these samples only. An app passes its own icons. */
const drawings = {
  today: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  berths: "M12 3v18M5 12c0 5 3 8 7 9 4-1 7-4 7-9M9 6a3 3 0 106 0 3 3 0 10-6 0",
  arrivals: "M4 17c3 3 13 3 16 0l1-5H3zM12 12V4l6 5",
  tides: "M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0",
  tasks: "M4 6l2 2 3-3M4 16l2 2 3-3M13 7h7M13 17h7",
  repairs: "M14 6a4 4 0 005 5l-9 9-4-4 9-9z",
  files: "M4 6h6l2 2h8v11H4z",
  reports: "M5 20V11M12 20V4M19 20v-6",
  people: "M8 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2 20c0-4 3-6 6-6s6 2 6 6M16 5a3 3 0 010 6M17 14c3 .4 5 2.4 5 6",
  settings: "M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M10 15v4",
};
const Icon = ({ of }: { of: keyof typeof drawings }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <path d={drawings[of]} />
  </svg>
);

/** An invented mark. */
const mark =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#6d4fd0"/><path d="M20 44V20h10a8 8 0 010 16H20m14 8l10-12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  );

const berths = ["North quay", "South quay", "Fuel dock", "Fish market", "Ferry steps", "Dry dock", "Pilot station", "Old basin", "Breakwater"];

/** What stands in the page: enough to scroll. */
const page = (
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {berths.map((berth, i) => (
      <Card key={berth}>
        <CardHeader>
          <CardTitle>{berth}</CardTitle>
          <CardDescription>{i % 3 === 0 ? "Free until the evening tide" : "Taken, leaves with the morning tide"}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-body role-default">Depth at low water: {4 + (i % 4)} metres. Shore power on both sides.</p>
        </CardContent>
      </Card>
    ))}
  </div>
);

const bar = (
  <ShellBar>
    <Breadcrumbs>
      <Breadcrumb current>Berths</Breadcrumb>
    </Breadcrumbs>
    <ShellActions>
      <Button variant="secondary">Print</Button>
      <Button>New berth</Button>
    </ShellActions>
  </ShellBar>
);

const account = (
  <ShellNavFooter>
    <ShellNavItem href="#account" icon={<Avatar fallback="ML" aria-hidden="true" />}>
      Mara Lindholm
    </ShellNavItem>
  </ShellNavFooter>
);

const places = (
  <>
    <ShellNavItem href="#today" icon={<Icon of="today" />}>
      Today
    </ShellNavItem>
    <ShellNavGroup label="Harbour">
      <ShellNavItem href="#berths" icon={<Icon of="berths" />} current>
        Berths
      </ShellNavItem>
      <ShellNavItem href="#arrivals" icon={<Icon of="arrivals" />} badge="12">
        Arrivals
      </ShellNavItem>
      <ShellNavItem href="#tides" icon={<Icon of="tides" />}>
        Tides
      </ShellNavItem>
    </ShellNavGroup>
    <ShellNavGroup label="Work">
      <ShellNavItem href="#tasks" icon={<Icon of="tasks" />} badge="3">
        Tasks
      </ShellNavItem>
      <ShellNavItem href="#repairs" icon={<Icon of="repairs" />}>
        Repairs
      </ShellNavItem>
      <ShellNavItem href="#files" icon={<Icon of="files" />}>
        Files
      </ShellNavItem>
    </ShellNavGroup>
  </>
);

/** Marks the button that only a phone shows, so that the picture of a phone is taken with it pressed. */
function PressOnPhone({ name }: { name: string }) {
  const here = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    const button = here.current!.closest("[data-8gn1-shell]")!.querySelector<HTMLElement>(`[aria-label="${name}"]`);
    if (button?.getClientRects().length) button.dataset.sampleTrigger = "click";
  }, [name]);
  return <span ref={here} hidden />;
}

/** The side frame. The navigation is open in a wide window, and folds itself to icons in a narrower one. */
export const side = () => (
  <TooltipProvider>
    <Shell nav="side">
      <ShellNav label="Main">
        <ShellBrand name="Harbour" logo={mark} href="#home" />
        {places}
        {account}
      </ShellNav>
      {bar}
      <ShellMain>{page}</ShellMain>
    </Shell>
  </TooltipProvider>
);

/** Folded to icons. Rest the pointer on one to see its name. The button at the start of the bar opens the navigation again. */
export const folded = () => (
  <TooltipProvider>
    <Shell nav="side" defaultNavFolded>
      <ShellNav label="Main">
        <ShellBrand name="Harbour" logo={mark} href="#home" />
        {places}
        {account}
      </ShellNav>
      {bar}
      <ShellMain>{page}</ShellMain>
    </Shell>
  </TooltipProvider>
);

const teams = ["Pilots", "Divers", "Crane crew", "Night watch", "Fuel team", "Ferry crew", "Ice patrol", "Line handlers", "Radio room", "Tug crews"];

/** A long navigation scrolls inside itself. The mark stays at the top and the account at the foot. */
export const longNavigation = () => (
  <TooltipProvider>
    <Shell nav="side">
      <ShellNav label="Main">
        <ShellBrand name="Harbour" logo={mark} href="#home" />
        {places}
        <ShellNavGroup label="Teams">
          {teams.map((team) => (
            <ShellNavItem key={team} href={`#${team}`} icon={<Icon of="people" />}>
              {team}
            </ShellNavItem>
          ))}
        </ShellNavGroup>
        <ShellNavGroup label="Office">
          <ShellNavItem href="#reports" icon={<Icon of="reports" />}>
            Reports
          </ShellNavItem>
          <ShellNavItem href="#settings" icon={<Icon of="settings" />}>
            Settings
          </ShellNavItem>
        </ShellNavGroup>
        {account}
      </ShellNav>
      {bar}
      <ShellMain>{page}</ShellMain>
    </Shell>
  </TooltipProvider>
);

/** On a phone the navigation is a drawer. The button with three lines opens it. The trail is one step back and the title. */
export const drawer = () => (
  <TooltipProvider>
    <Shell nav="side">
      <ShellNav label="Main">
        <ShellBrand name="Harbour" logo={mark} href="#home" />
        {places}
        {account}
      </ShellNav>
      <ShellBar>
        <Breadcrumbs>
          <Breadcrumb href="#harbour">Harbour</Breadcrumb>
          <Breadcrumb href="#berths">Berths</Breadcrumb>
          <Breadcrumb current>North quay</Breadcrumb>
        </Breadcrumbs>
        <ShellActions>
          <Button variant="secondary">Print</Button>
          <Button>Edit</Button>
        </ShellActions>
      </ShellBar>
      <ShellMain>
        <PressOnPhone name="Open the navigation" />
        {page}
      </ShellMain>
    </Shell>
  </TooltipProvider>
);

/** On a phone the main action stays in the bar, and the others wait behind the button with three dots. */
export const moreActions = () => (
  <TooltipProvider>
    <Shell nav="side">
      <ShellNav label="Main">
        <ShellBrand name="Harbour" logo={mark} href="#home" />
        {places}
        {account}
      </ShellNav>
      <ShellBar>
        <Breadcrumbs>
          <Breadcrumb current>Files</Breadcrumb>
        </Breadcrumbs>
        <ShellActions>
          <Button variant="secondary" asChild>
            <a href="#print">
              <Icon of="reports" />
              Print
            </a>
          </Button>
          <Button variant="destructive">Delete</Button>
          <Button>New file</Button>
        </ShellActions>
      </ShellBar>
      <ShellMain>
        <PressOnPhone name="More actions" />
        {page}
      </ShellMain>
    </Shell>
  </TooltipProvider>
);

/** With less room, from `Density` around the whole frame. On a phone it is comfortable all the same. */
export const compact = () => (
  <TooltipProvider>
    <Density value="compact" asChild>
      <Shell nav="side">
        <ShellNav label="Main">
          <ShellBrand name="Harbour" logo={mark} href="#home" />
          {places}
          {account}
        </ShellNav>
        {bar}
        <ShellMain>{page}</ShellMain>
      </Shell>
    </Density>
  </TooltipProvider>
);

/** Stands for a framework's link component: it takes the address as `to`. */
const RouterLink = React.forwardRef<HTMLAnchorElement, React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }>(({ to, ...props }, ref) => <a ref={ref} href={to} {...props} />);

/** `asChild` hands the look to your framework's own link. A small app may leave out groups and the account. */
export const withYourOwnLinks = () => (
  <TooltipProvider>
    <Shell nav="side">
      <ShellNav label="Main">
        <ShellBrand name="Harbour" logo={mark} asChild>
          <RouterLink to="#home" />
        </ShellBrand>
        <ShellNavItem asChild icon={<Icon of="berths" />} current>
          <RouterLink to="#berths">Berths</RouterLink>
        </ShellNavItem>
        <ShellNavItem asChild icon={<Icon of="arrivals" />} badge="12">
          <RouterLink to="#arrivals">Arrivals</RouterLink>
        </ShellNavItem>
        <ShellNavItem asChild icon={<Icon of="reports" />}>
          <RouterLink to="#reports">Reports</RouterLink>
        </ShellNavItem>
      </ShellNav>
      {bar}
      <ShellMain>{page}</ShellMain>
    </Shell>
  </TooltipProvider>
);

/** Places inside `Berths`. The person is at one of them. */
const inBerths = (
  <>
    <ShellNavItem href="#north" current>
      North quay
    </ShellNavItem>
    <ShellNavItem href="#south">South quay</ShellNavItem>
    <ShellNavItem href="#fuel">Fuel dock</ShellNavItem>
  </>
);
const withSections = (berths: React.ReactNode, props?: ShellProps, content: React.ReactNode = page) => (
  <TooltipProvider>
    <Shell nav="side" {...props}>
      <ShellNav label="Main">
        <ShellBrand name="Harbour" logo={mark} href="#home" />
        <ShellNavItem href="#today" icon={<Icon of="today" />}>
          Today
        </ShellNavItem>
        <ShellNavGroup label="Harbour">
          {berths}
          <ShellNavItem href="#arrivals" icon={<Icon of="arrivals" />} badge="12">
            Arrivals
          </ShellNavItem>
          <ShellNavSection label="Repairs" icon={<Icon of="repairs" />}>
            <ShellNavItem href="#planned" badge="4">
              Planned
            </ShellNavItem>
            <ShellNavItem href="#done">Done</ShellNavItem>
          </ShellNavSection>
          <ShellNavItem href="#tides" icon={<Icon of="tides" />}>
            Tides
          </ShellNavItem>
        </ShellNavGroup>
        {account}
      </ShellNav>
      <ShellBar>
        <Breadcrumbs>
          <Breadcrumb>Berths</Breadcrumb>
          <Breadcrumb current>North quay</Breadcrumb>
        </Breadcrumbs>
        <ShellActions>
          <Button>New berth</Button>
        </ShellActions>
      </ShellBar>
      <ShellMain>{content}</ShellMain>
    </Shell>
  </TooltipProvider>
);

/** A second level: places that hold places. The one with the current place inside is open. Press a name to open or close it. */
export const sections = () =>
  withSections(
    <ShellNavSection label="Berths" icon={<Icon of="berths" />}>
      {inBerths}
    </ShellNavSection>,
  );

/** The same on a phone, where the navigation is a drawer. A section opens in place, and its name leaves the drawer open. */
export const drawerSection = () =>
  withSections(
    <ShellNavSection label="Berths" icon={<Icon of="berths" />}>
      {inBerths}
    </ShellNavSection>,
    undefined,
    <>
      <PressOnPhone name="Open the navigation" />
      {page}
    </>,
  );

/** Closed, a section shows by its colour that the current place is inside. */
export const sectionClosed = () =>
  withSections(
    <ShellNavSection label="Berths" icon={<Icon of="berths" />} defaultOpen={false}>
      {inBerths}
    </ShellNavSection>,
  );

/** Folded to icons. Press the icon of a section: a small panel with its places opens beside it. */
export const sectionsFolded = () =>
  withSections(
    <ShellNavSection label="Berths" icon={<Icon of="berths" />}>
      {inBerths}
    </ShellNavSection>,
    { defaultNavFolded: true },
  );

/** Marks what a picture of a wide window presses, so that the picture shows it open. A phone has no row, and there the
 *  mark lands on nothing that is seen. */
function PressInRow({ what }: { what: string }) {
  const here = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    const shell = here.current!.closest("[data-8gn1-shell]")!;
    // "More" is there once the row has been measured, a moment after the page.
    const soon = requestAnimationFrame(() => {
      const button = shell.querySelector<HTMLElement>(what);
      if (button?.getClientRects().length) button.dataset.sampleTrigger = "click";
    });
    return () => cancelAnimationFrame(soon);
  }, [what]);
  return <span ref={here} hidden />;
}

/** The top frame: the navigation is a row above the page. The parts are the same as beside it, and the icons are not drawn.
 *  On a phone it is the same drawer. */
export const top = () => (
  <TooltipProvider>
    <Shell nav="top">
      <ShellNav label="Main">
        <ShellBrand name="Harbour" logo={mark} href="#home" />
        {places}
        {account}
      </ShellNav>
      {bar}
      <ShellMain>{page}</ShellMain>
    </Shell>
  </TooltipProvider>
);

/** More places than the row has room for: the rest are behind "More". The current one stays in the row. Narrow the window
 *  and more of them go there. */
export const topMore = () => (
  <TooltipProvider>
    <Shell nav="top">
      <ShellNav label="Main">
        <ShellBrand name="Harbour" logo={mark} href="#home" />
        {places}
        <ShellNavGroup label="Teams">
          {teams.map((team, i) => (
            <ShellNavItem key={team} href={`#team-${i}`}>
              {team}
            </ShellNavItem>
          ))}
        </ShellNavGroup>
        {account}
      </ShellNav>
      {bar}
      <ShellMain>
        <PressInRow what="[data-8gn1-shell-more]" />
        {page}
      </ShellMain>
    </Shell>
  </TooltipProvider>
);

/** A section in the row. Press its name: a small panel with its places opens under it. */
export const topSection = () =>
  withSections(
    <ShellNavSection label="Berths" icon={<Icon of="berths" />}>
      {inBerths}
    </ShellNavSection>,
    { nav: "top" },
    <>
      <PressInRow what="[data-8gn1-shell-nav-section] [data-8gn1-popover-trigger]" />
      {page}
    </>,
  );

/** While the app starts: the mark in the middle of the screen, slowly fading in and out. It is as tall as the window; this sample is made shorter. */
export const splash = () => <ShellSplash logoSrc={mark} label="Harbour" className="min-h-64" />;

/** One job from start to end, with no navigation: the product, one step back, and the name of the job. */
export const noNavigation = () => (
  <TooltipProvider>
    <Shell>
      <ShellBar>
        <ShellBrand name="Harbour" logo={mark} href="#home" />
        <Breadcrumbs>
          <Breadcrumb href="#harbour">North harbour</Breadcrumb>
          <Breadcrumb href="#berths">Berths</Breadcrumb>
          <Breadcrumb current>New berth</Breadcrumb>
        </Breadcrumbs>
        <ShellActions>
          <Button variant="secondary">Save for later</Button>
          <Button>Add berth</Button>
        </ShellActions>
      </ShellBar>
      <ShellMain>
        <div className="mx-auto grid max-w-md gap-4">
          <Field label="Name" htmlFor="name">
            <Input id="name" defaultValue="Lighthouse steps" />
          </Field>
          <Field label="Depth at low water, in metres" htmlFor="depth">
            <Input id="depth" defaultValue="4" />
          </Field>
          <Field label="Who looks after it" htmlFor="keeper" hint="They hear about every boat that asks for the berth.">
            <Input id="keeper" defaultValue="Mara Lindholm" />
          </Field>
        </div>
      </ShellMain>
    </Shell>
  </TooltipProvider>
);
