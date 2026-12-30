import * as React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { Avatar } from "../src/components/avatar/avatar";
import { Breadcrumb, Breadcrumbs } from "../src/components/breadcrumbs/breadcrumbs";
import { Button } from "../src/components/button/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "../src/components/dialog/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../src/components/dropdown-menu/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "../src/components/popover/popover";
import { Density } from "../src/components/density/density";
import { Shell, ShellActions, ShellBar, ShellBrand, ShellMain, ShellNav, ShellNavFooter, ShellNavGroup, ShellNavItem, ShellNavSection } from "../src/components/shell/shell";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../src/components/tooltip/tooltip";

// The page of shell-top.spec.ts: a top frame with any number of places. Only a browser has widths.
export interface Case {
  /** The places, by name. */
  places?: string[];
  /** The one that is current, by name. */
  current?: string;
  /** A section of three places stands before the place with this number. */
  section?: number;
  /** Places from this number on stand under a heading. */
  group?: number;
  brand?: string;
  account?: string | null;
  dir?: "rtl";
  comfortable?: boolean;
  /** Each place stands in an element of the app's own. */
  wrapped?: boolean;
  /** Two places at the end that open something of their own: a menu and a dialog. */
  opens?: boolean;
  /** The last place opens a popover. */
  filter?: boolean;
  /** The app has something of its own after the first place, and a button after the last one, in the group if there is one. */
  own?: boolean;
}

export const PLACES = ["Today", "Berths", "Arrivals", "Tides", "Tasks", "Repairs", "Files", "Reports"];

function Drawn({ places = PLACES, current, section, group, brand = "Harbour", account = "Mara Lindholm", opens, wrapped, filter, own }: Case) {
  const [at, setAt] = React.useState(current);
  React.useEffect(() => setAt(current), [current]);
  const place = (name: string) => (
    <ShellNavItem key={name} href={`#${name}`} current={at === name} onClick={() => setAt(name)}>
      {name}
    </ShellNavItem>
  );
  const all = places.map(place).map((it) => (wrapped ? <div key={it.key}>{it}</div> : it));
  if (section !== undefined) all.splice(section, 0, <ShellNavSection key="section" label="Harbours">{["North", "South", "East"].map(place)}</ShellNavSection>);
  if (opens) {
    all.push(
      <Tooltip key="tip">
        <TooltipTrigger asChild>
          <ShellNavItem href="#tipped">Tipped</ShellNavItem>
        </TooltipTrigger>
        <TooltipContent>More about it</TooltipContent>
      </Tooltip>,
      <DropdownMenu key="menu">
        <DropdownMenuTrigger asChild>
          <ShellNavItem asChild>
            <button type="button">Change</button>
          </ShellNavItem>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>North harbour</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
      <Dialog key="dialog">
        <DialogTrigger asChild>
          <ShellNavItem asChild>
            <button type="button">Settings</button>
          </ShellNavItem>
        </DialogTrigger>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Settings</DialogTitle>
          <Button>Keep</Button>
        </DialogContent>
      </Dialog>,
    );
  }
  if (filter) {
    all.push(
      <Popover key="filter">
        <PopoverTrigger asChild>
          <ShellNavItem asChild>
            <button type="button">Filter</button>
          </ShellNavItem>
        </PopoverTrigger>
        <PopoverContent>
          <Button>Only mine</Button>
        </PopoverContent>
      </Popover>,
    );
  }
  if (own) {
    all.splice(1, 0, <div key="own" id="own" style={{ width: 20, height: 20 }} />);
    all.push(
      <Button key="add" variant="ghost">
        Add
      </Button>,
    );
  }
  const before = group === undefined ? all : all.slice(0, group);
  return (
    <TooltipProvider>
      <Shell nav="top">
        <ShellNav label="Main">
          <ShellBrand name={brand} href="#home" />
          {before}
          {group === undefined ? null : <ShellNavGroup label="Work">{all.slice(group)}</ShellNavGroup>}
          {account === null ? null : (
            <ShellNavFooter>
              <ShellNavItem href="#account" icon={<Avatar fallback="ML" aria-hidden="true" />}>
                {account}
              </ShellNavItem>
            </ShellNavFooter>
          )}
        </ShellNav>
        <ShellBar>
          <Breadcrumbs>
            <Breadcrumb current>{at ?? "Home"}</Breadcrumb>
          </Breadcrumbs>
          <ShellActions>
            <Button>New berth</Button>
          </ShellActions>
        </ShellBar>
        <ShellMain>
          <p style={{ height: 1200 }}>The page.</p>
        </ShellMain>
      </Shell>
    </TooltipProvider>
  );
}

const around = (it: Case) =>
  it.comfortable ? (
    <Density mode="comfortable">
      <Drawn {...it} />
    </Density>
  ) : (
    <Drawn {...it} />
  );

/** A box of our own: the harness has drawn into its own one. */
function box() {
  document.getElementById("root")!.remove();
  const el = document.body.appendChild(document.createElement("div"));
  return el;
}

let root: ReturnType<typeof createRoot> | undefined;
export function draw(it: Case) {
  root ??= createRoot(box());
  document.documentElement.dir = it.dir ?? "ltr";
  root.render(around(it));
}

/** What a server writes, before any code of the page has run. `wake` then runs it. */
export function serve(it: Case) {
  document.documentElement.dir = it.dir ?? "ltr";
  const el = box();
  el.innerHTML = renderToString(around(it));
  (window as unknown as { wake: () => void }).wake = () => void hydrateRoot(el, around(it), { onRecoverableError: (error) => console.error(String(error)) });
}
