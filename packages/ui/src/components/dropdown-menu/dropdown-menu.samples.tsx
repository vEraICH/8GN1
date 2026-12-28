import * as React from "react";
import { Button } from "../button/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuItemIndicator,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSwitchItem,
  DropdownMenuTrigger,
} from "./dropdown-menu";

/** A menu of actions: plain items, a disabled item, a separator and a destructive item. */
export const actions = () => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button variant="secondary" data-sample-trigger="click">
        Actions
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start">
      <DropdownMenuItem>Rename</DropdownMenuItem>
      <DropdownMenuItem>Duplicate</DropdownMenuItem>
      <DropdownMenuItem disabled>Move to another project</DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem variant="destructive">Delete</DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

const check = (
  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

function SortMenu() {
  const [sort, setSort] = React.useState("updated");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" data-sample-trigger="click">
          Sort
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuRadioGroup value={sort} onValueChange={setSort}>
          <DropdownMenuLabel>Sort by</DropdownMenuLabel>
          {[
            ["updated", "Last updated"],
            ["created", "Date created"],
            ["name", "Name"],
          ].map(([value, text]) => (
            <DropdownMenuRadioItem key={value} value={value!} className="justify-between">
              {text}
              <DropdownMenuItemIndicator>{check}</DropdownMenuItemIndicator>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** A menu that picks one of several: a label, and a tick on the current choice. */
export const pickOne = () => <SortMenu />;

function ViewMenu() {
  const [done, setDone] = React.useState(true);
  const [wide, setWide] = React.useState(false);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" data-sample-trigger="click">
          View
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Show</DropdownMenuLabel>
          <DropdownMenuSwitchItem checked={done} onCheckedChange={setDone}>
            Finished work
          </DropdownMenuSwitchItem>
          <DropdownMenuSwitchItem checked={wide} onCheckedChange={setWide}>
            Wide rows
          </DropdownMenuSwitchItem>
          <DropdownMenuSwitchItem checked={false} onCheckedChange={() => {}} disabled>
            Archived projects
          </DropdownMenuSwitchItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem>All settings</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Settings that are on or off. The menu stays open while they are turned. */
export const settings = () => <ViewMenu />;
