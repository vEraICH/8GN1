import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuSwitchItem,
  DropdownMenuTrigger,
} from "@8gn1/ui";
import { useStore, type ListView } from "../store";
import { icons } from "../parts";

const COLUMNS: { key: keyof ListView["columns"]; label: string }[] = [
  { key: "owner", label: "Owner" },
  { key: "due", label: "Due date" },
  { key: "priority", label: "Priority" },
  { key: "stage", label: "Stage" },
  { key: "project", label: "Project" },
];

/** How the list of tasks is shown, kept behind one button. */
export function ViewMenu() {
  const { view, setView } = useStore();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button data-8gn1-block="screen-settings" iconOnly variant="ghost" aria-label="Task list settings">
          {icons.view}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {COLUMNS.map(({ key, label }) => (
          <DropdownMenuSwitchItem
            key={key}
            checked={view.columns[key]}
            onCheckedChange={(on) => setView({ columns: { ...view.columns, [key]: on } })}
          >
            {label} column
          </DropdownMenuSwitchItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuSwitchItem checked={view.grouped} onCheckedChange={(grouped) => setView({ grouped })}>
          Group by project
        </DropdownMenuSwitchItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
