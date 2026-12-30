// A living example of the block "a screen's settings". Read it; do not import it.
// Build your own from the same parts, with your own words and data.
import * as React from "react";
import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuItemIndicator,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSwitchItem,
  DropdownMenuTrigger,
  Switch,
} from "@8gn1/ui";

const GROUPS = [
  { value: "person", label: "Person", detail: "One row for each person" },
  { value: "project", label: "Project", detail: "One row for each project" },
];

const COLUMNS = ["Waiting", "Doing", "In review", "Shipped"];

// The package carries no icons, so bring your own. This drawing is Lucide's "settings".
const gear = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

// What is shown on the chosen one of several.
const tick = (
  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

/** `press` is for this package's own pictures, which press what is marked. Leave it out. */
function BoardHeader({ press }: { press?: boolean }) {
  // How this screen is shown lives here. Each change takes effect at once.
  const [planning, setPlanning] = React.useState(true);
  const [finished, setFinished] = React.useState(false);
  const [mine, setMine] = React.useState(false);
  const [group, setGroup] = React.useState("person");
  const [columns, setColumns] = React.useState(COLUMNS);
  const [choosing, setChoosing] = React.useState(false);

  return (
    <header className="flex max-w-md flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface px-3 py-1.5">
      <h2 className="text-title role-strong">Board</h2>
      <div className="flex items-center gap-1">
        <Button>New card</Button>
        {/* One gear for the screen, at the end of its header. */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              data-8gn1-block="screen-settings"
              data-sample-trigger={press ? "click" : undefined}
              iconOnly
              variant="ghost"
              aria-label="Board settings"
            >
              {gear}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {/* First what is on or off. */}
            <DropdownMenuSwitchItem checked={planning} onCheckedChange={setPlanning} detail="Estimates, dates and dependencies">
              Planning details
            </DropdownMenuSwitchItem>
            <DropdownMenuSwitchItem checked={finished} onCheckedChange={setFinished} detail="Cards closed this month">
              Finished work
            </DropdownMenuSwitchItem>
            <DropdownMenuSwitchItem checked={mine} onCheckedChange={setMine} detail="Those assigned to you">
              Only my cards
            </DropdownMenuSwitchItem>
            <DropdownMenuSeparator />
            {/* Then one of several. Its heading stands inside the group. */}
            <DropdownMenuRadioGroup value={group} onValueChange={setGroup}>
              <DropdownMenuLabel>Group by</DropdownMenuLabel>
              {GROUPS.map((choice) => (
                <DropdownMenuRadioItem key={choice.value} value={choice.value} detail={choice.detail} className="justify-between">
                  {choice.label}
                  <DropdownMenuItemIndicator>{tick}</DropdownMenuItemIndicator>
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            {/* Last what opens something larger. */}
            <DropdownMenuItem onSelect={() => setChoosing(true)} detail="Which ones are shown">
              Choose columns
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* The dialog stands beside the menu. Inside it, it would close with the menu. */}
      <Dialog open={choosing} onOpenChange={setChoosing}>
        <DialogContent size="sm" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>Choose columns</DialogTitle>
          </DialogHeader>
          <DialogBody>
            {COLUMNS.map((name) => (
              <label key={name} className="flex items-center justify-between gap-3">
                <span>{name}</span>
                <Switch
                  label={name}
                  checked={columns.includes(name)}
                  onCheckedChange={(on) => setColumns((now) => (on ? [...now, name] : now.filter((other) => other !== name)))}
                />
              </label>
            ))}
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button>Done</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </header>
  );
}

/** Closed: one gear at the end of the screen's header. */
export const closed = () => <BoardHeader />;

/** Open, once the gear is pressed: what is on or off, then one of several, then what opens something larger. */
export const open = () => <BoardHeader press />;
