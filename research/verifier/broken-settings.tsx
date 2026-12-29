// A block whose name stands on the button that opens it (issue #481), with faults planted on purpose, and right ones.
// Each fault is marked FAULT, on the line the report should point at; MAYBE marks a report that must not be certain.
// The composition is the one of the design, in planted-blocks/, so that this file does not wait for the block itself.
import * as React from "react";
import { TheirGear, TheirMenu } from "@acme/not-read";
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuSwitchItem, DropdownMenuTrigger, ShellActions } from "@8gn1/ui";

const Gear = () => <svg aria-hidden="true" />;

// ---- Right: the whole block, as the design draws it
export const right = ({ done, by }: { done: boolean; by: string }) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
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
    <DropdownMenuTrigger asChild>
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
    <DropdownMenuTrigger asChild>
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
    <DropdownMenuTrigger asChild>
      <Button iconOnly variant="ghost" aria-label="Board settings"><Gear /></Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent data-8gn1-block="screen-settings" align="end"> {/* FAULT block-composition */}
      <DropdownMenuSwitchItem checked>Finished tasks</DropdownMenuSwitchItem>
    </DropdownMenuContent>
  </DropdownMenu>
);
export const noMenuAround = () => (
  <header>
    <Button data-8gn1-block="screen-settings" iconOnly variant="ghost" aria-label="Board settings"><Gear /></Button> {/* FAULT block-composition */}
  </header>
);
// A gear in a file of its own, or handed to a menu that was not read: the menu may be around it there.
export const gearAlone = () => (
  <Button data-8gn1-block="screen-settings" iconOnly variant="ghost" aria-label="Board settings"><Gear /></Button> // MAYBE block-composition
);
export const gearHandedOn = () => (
  <TheirMenu trigger={<Button data-8gn1-block="screen-settings" iconOnly variant="ghost" aria-label="Board settings"><Gear /></Button>} /> // MAYBE block-composition
);
// The name on a gear that was not read: it may hand it to its Button. The menu is still held to the rest.
export const theirGear = () => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild> {/* MAYBE block-composition */}
      <TheirGear data-8gn1-block="screen-settings" />
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuItem variant="destructive">Delete the board</DropdownMenuItem> {/* FAULT block-composition */}
    </DropdownMenuContent>
  </DropdownMenu>
);
// Without `asChild` the gear is a button inside a button.
export const buttonInAButton = () => (
  <DropdownMenu> {/* FAULT block-composition */}
    <DropdownMenuTrigger>
      <Button data-8gn1-block="screen-settings" iconOnly variant="ghost" aria-label="Board settings"><Gear /></Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuSwitchItem checked>Finished tasks</DropdownMenuSwitchItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

// ---- The gear is icon-only and quiet
export const gearWithWords = () => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild> {/* FAULT block-composition */}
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
    <DropdownMenuTrigger asChild>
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

// The same without a one-of-several between them: what comes after that also comes after the switches.
export const itemBeforeASwitch = () => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button data-8gn1-block="screen-settings" iconOnly variant="ghost" aria-label="Board settings"><Gear /></Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuItem>Choose columns…</DropdownMenuItem> {/* FAULT block-composition */}
      <DropdownMenuSwitchItem checked>Finished tasks</DropdownMenuSwitchItem>
    </DropdownMenuContent>
  </DropdownMenu>
);
// Right: a choice of two lists, each in order and each short enough, and an item written in two ways.
export const twoViews = ({ board, fixed }: { board: boolean; fixed: boolean }) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button data-8gn1-block="screen-settings" iconOnly variant="ghost" aria-label="View settings"><Gear /></Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      {board ? (
        <>
          <DropdownMenuSwitchItem checked>Finished tasks</DropdownMenuSwitchItem>
          <DropdownMenuSwitchItem checked>Only mine</DropdownMenuSwitchItem>
          <DropdownMenuSwitchItem checked>Dates</DropdownMenuSwitchItem>
          <DropdownMenuItem>Choose columns…</DropdownMenuItem>
        </>
      ) : (
        <>
          <DropdownMenuSwitchItem checked>Finished tasks</DropdownMenuSwitchItem>
          <DropdownMenuRadioGroup value="stage">
            <DropdownMenuLabel>Group by</DropdownMenuLabel>
            <DropdownMenuRadioItem value="stage">Stage</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="owner">Owner</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuItem>Choose fields…</DropdownMenuItem>
        </>
      )}
      {fixed && <DropdownMenuItem>Let it move…</DropdownMenuItem>}
      {!fixed && <DropdownMenuItem>Keep it on top…</DropdownMenuItem>}
    </DropdownMenuContent>
  </DropdownMenu>
);
// Right: exactly eight.
export const eight = () => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button data-8gn1-block="screen-settings" iconOnly variant="ghost" aria-label="Board settings"><Gear /></Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      {["Finished", "Mine", "Dates", "Estimates", "Owners", "Tags"].map((name) => (
        <DropdownMenuSwitchItem key={name} checked>{name}</DropdownMenuSwitchItem>
      ))}
      <DropdownMenuItem>Choose columns…</DropdownMenuItem>
      <DropdownMenuItem>Choose fields…</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);
// Eight that are always there, and one that comes only sometimes.
export const nineSometimes = ({ may }: { may: boolean }) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button data-8gn1-block="screen-settings" iconOnly variant="ghost" aria-label="Board settings"><Gear /></Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end"> {/* MAYBE block-composition */}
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
      {may && <DropdownMenuItem>Choose fields…</DropdownMenuItem>}
    </DropdownMenuContent>
  </DropdownMenu>
);

// ---- At once, and nothing that deletes
export const saveInside = ({ kind }: { kind: "default" | "destructive" }) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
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
    <DropdownMenuTrigger asChild>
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
      <DropdownMenuTrigger asChild>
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
      <DropdownMenuTrigger asChild>
        <Button variant="secondary">More</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>Archive</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </ShellActions>
);
// An icon-only button somewhere else in the menu does not make it a gear.
export const wordsAndAnIcon = () => (
  <ShellActions>
    <DropdownMenu> {/* MAYBE component-composition */}
      <DropdownMenuTrigger asChild>
        <Button variant="secondary">More</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <Button iconOnly variant="ghost" aria-label="Close"><Gear /></Button>
      </DropdownMenuContent>
    </DropdownMenu>
  </ShellActions>
);
// Nor does one inside an element of the page's own: the frame sees only what stands directly in it.
export const gearInADiv = () => (
  <ShellActions>
    <Button>New task</Button> {/* FAULT component-composition */}
    <div> {/* MAYBE component-composition */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button iconOnly variant="ghost" aria-label="Board settings"><Gear /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Choose columns…</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  </ShellActions>
);
// Whether the button is icon-only, the code does not say.
export const perhapsAGear = ({ narrow }: { narrow: boolean | undefined }) => (
  <ShellActions>
    <DropdownMenu> {/* MAYBE component-composition */}
      <DropdownMenuTrigger asChild>
        <Button iconOnly={narrow} variant="ghost" aria-label="Board settings"><Gear /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem>Choose columns…</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  </ShellActions>
);

// ---- Added by the builder after the review
// Out of order, and each of the two depends on something else: nothing says that both are there.
export const outOfOrderPerhaps = ({ a, b }: { a: boolean; b: boolean }) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button data-8gn1-block="screen-settings" iconOnly variant="ghost" aria-label="Board settings"><Gear /></Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      {a && <DropdownMenuItem>Choose columns…</DropdownMenuItem>} {/* MAYBE block-composition */}
      {b && <DropdownMenuSwitchItem checked>Finished tasks</DropdownMenuSwitchItem>}
    </DropdownMenuContent>
  </DropdownMenu>
);
// Right: a second menu opens from an entry. What is in it is not counted with the first one's entries.
export const aMenuInTheMenu = () => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button data-8gn1-block="screen-settings" iconOnly variant="ghost" aria-label="Board settings"><Gear /></Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuSwitchItem checked>Finished tasks</DropdownMenuSwitchItem>
      <DropdownMenuSwitchItem checked>Only mine</DropdownMenuSwitchItem>
      <DropdownMenuSwitchItem checked>Estimates</DropdownMenuSwitchItem>
      <DropdownMenuSwitchItem checked>Dates</DropdownMenuSwitchItem>
      <DropdownMenuSwitchItem checked>Owners</DropdownMenuSwitchItem>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <DropdownMenuItem>Columns…</DropdownMenuItem>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Title</DropdownMenuItem>
          <DropdownMenuItem>Owner</DropdownMenuItem>
          <DropdownMenuItem>Due</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </DropdownMenuContent>
  </DropdownMenu>
);

export const unused = [React];
