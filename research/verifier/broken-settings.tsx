// A block whose name stands on the button that opens it (issue #481), with faults planted on purpose, and right ones.
// Each fault is marked FAULT, on the line the report should point at; MAYBE marks a report that must not be certain.
// The composition is the one of the design, in planted-blocks/, so that this file does not wait for the block itself.
import * as React from "react";
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuSwitchItem, DropdownMenuTrigger, ShellActions } from "@8gn1/ui";

const Gear = () => <svg aria-hidden="true" />;

// ---- Right: the whole block, as the design draws it
export const right = ({ done, by }: { done: boolean; by: string }) => (
  <DropdownMenu>
    <DropdownMenuTrigger>
      <Button data-8gn1-block="screen-settings" iconOnly variant="ghost" aria-label="Board settings"><Gear /></Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuSwitchItem checked={done}>Finished tasks</DropdownMenuSwitchItem>
      <DropdownMenuSwitchItem checked={false}>Only mine</DropdownMenuSwitchItem>
      <DropdownMenuSeparator />
      <DropdownMenuRadioGroup value={by}>
        <DropdownMenuLabel>Group by</DropdownMenuLabel>
        <DropdownMenuRadioItem value="stage">Stage</DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="owner">Owner</DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
      <DropdownMenuSeparator />
      <DropdownMenuItem>Choose columns…</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

// Right: only what opens something larger. Nothing comes before it, so "after" has nothing to say.
export const onlyAnItem = () => (
  <DropdownMenu>
    <DropdownMenuTrigger>
      <Button data-8gn1-block="screen-settings" iconOnly variant="ghost" aria-label="List settings"><Gear /></Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuItem>Choose columns…</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

// Right: a list of settings from data. How many there are is not known, so the count says nothing.
export const fromData = ({ settings }: { settings: { id: string; name: string; on: boolean }[] }) => (
  <DropdownMenu>
    <DropdownMenuTrigger>
      <Button data-8gn1-block="screen-settings" iconOnly variant="ghost" aria-label="List settings"><Gear /></Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      {settings.map((s) => (
        <DropdownMenuSwitchItem key={s.id} checked={s.on}>{s.name}</DropdownMenuSwitchItem>
      ))}
    </DropdownMenuContent>
  </DropdownMenu>
);

// ---- The name stands on the gear, inside a menu
export const nameOnTheContent = () => (
  <DropdownMenu>
    <DropdownMenuTrigger>
      <Button iconOnly variant="ghost" aria-label="Board settings"><Gear /></Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent data-8gn1-block="screen-settings" align="end"> {/* FAULT block-composition */}
      <DropdownMenuSwitchItem checked>Finished tasks</DropdownMenuSwitchItem>
    </DropdownMenuContent>
  </DropdownMenu>
);
export const noMenuAround = () => (
  <Button data-8gn1-block="screen-settings" iconOnly variant="ghost" aria-label="Board settings"><Gear /></Button> // FAULT block-composition
);

// ---- The gear is icon-only and quiet
export const gearWithWords = () => (
  <DropdownMenu>
    <DropdownMenuTrigger> {/* FAULT block-composition */}
      <Button data-8gn1-block="screen-settings" variant="ghost">Settings</Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuSwitchItem checked>Finished tasks</DropdownMenuSwitchItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

// ---- Simple first: what opens something larger comes last
export const itemFirst = () => (
  <DropdownMenu>
    <DropdownMenuTrigger>
      <Button data-8gn1-block="screen-settings" iconOnly variant="ghost" aria-label="Board settings"><Gear /></Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuRadioGroup value="stage"> {/* FAULT block-composition */}
        <DropdownMenuLabel>Group by</DropdownMenuLabel>
        <DropdownMenuRadioItem value="stage">Stage</DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="owner">Owner</DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
      <DropdownMenuSwitchItem checked>Finished tasks</DropdownMenuSwitchItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

// ---- At once, and nothing that deletes
export const saveInside = ({ kind }: { kind: "default" | "destructive" }) => (
  <DropdownMenu>
    <DropdownMenuTrigger>
      <Button data-8gn1-block="screen-settings" iconOnly variant="ghost" aria-label="Board settings"><Gear /></Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuSwitchItem checked>Finished tasks</DropdownMenuSwitchItem>
      <DropdownMenuItem variant="destructive">Delete the board</DropdownMenuItem> {/* FAULT block-composition */}
      <DropdownMenuItem variant={kind}>Reset</DropdownMenuItem> {/* MAYBE block-composition */}
      <Button>Save</Button> {/* FAULT block-composition */}
    </DropdownMenuContent>
  </DropdownMenu>
);

// ---- At most eight entries in all
export const nineEntries = () => (
  <DropdownMenu>
    <DropdownMenuTrigger>
      <Button data-8gn1-block="screen-settings" iconOnly variant="ghost" aria-label="Board settings"><Gear /></Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end"> {/* FAULT block-composition */}
      <DropdownMenuSwitchItem checked>Finished tasks</DropdownMenuSwitchItem>
      <DropdownMenuSwitchItem checked>Only mine</DropdownMenuSwitchItem>
      <DropdownMenuSwitchItem checked>Estimates</DropdownMenuSwitchItem>
      <DropdownMenuSwitchItem checked>Dates</DropdownMenuSwitchItem>
      <DropdownMenuRadioGroup value="stage">
        <DropdownMenuLabel>Group by</DropdownMenuLabel>
        <DropdownMenuRadioItem value="stage">Stage</DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="owner">Owner</DropdownMenuRadioItem>
        <DropdownMenuRadioItem value="none">Nothing</DropdownMenuRadioItem>
      </DropdownMenuRadioGroup>
      <DropdownMenuItem>Choose columns…</DropdownMenuItem>
      <DropdownMenuItem>Choose fields…</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

// ---- In the app frame: a gear with its menu is the frame's own, and is not counted with the page's actions
export const gearAmongActions = () => (
  <ShellActions>
    <Button variant="secondary">Share</Button>
    <Button variant="secondary">Export</Button>
    <Button>New task</Button>
    <DropdownMenu>
      <DropdownMenuTrigger>
        <Button data-8gn1-block="screen-settings" iconOnly variant="ghost" aria-label="Board settings"><Gear /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuSwitchItem checked>Finished tasks</DropdownMenuSwitchItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </ShellActions>
);
// A menu opened by a button with words is not: it stays in the bar on a phone, and that is said. Its button is
// counted with the page's actions, so the main one is no longer the last.
export const wordsAmongActions = () => (
  <ShellActions>
    <Button>New task</Button> {/* FAULT component-composition */}
    <DropdownMenu> {/* MAYBE component-composition */}
      <DropdownMenuTrigger>
        <Button variant="secondary">More</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>Archive</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </ShellActions>
);

export const unused = [React];
