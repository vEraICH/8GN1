import { createRoot } from "react-dom/client";
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "../src/components/combobox/combobox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuItemIndicator,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSwitchItem,
  DropdownMenuTrigger,
} from "../src/components/dropdown-menu/dropdown-menu";

// The page of focus-ring.spec.ts: a menu and a Combobox's list, where the keyboard and the pointer each mark a place.
const none = () => {};
const FRUIT = ["Apple", "Banana", "Cherry", "Date", "Elder"];

export function draw(what: "menu" | "list") {
  createRoot(document.getElementById("root")!).render(
    <div className="flex w-64 flex-col items-start gap-4 bg-background p-4">
      {what === "menu" ? (
        <DropdownMenu>
          <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem>Edit</DropdownMenuItem>
            <DropdownMenuItem>Copy</DropdownMenuItem>
            <DropdownMenuItem disabled>Move</DropdownMenuItem>
            <DropdownMenuRadioGroup value="name">
              <DropdownMenuRadioItem value="name">
                Name <DropdownMenuItemIndicator>✓</DropdownMenuItemIndicator>
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
            <DropdownMenuSwitchItem checked onCheckedChange={none}>
              Wrap
            </DropdownMenuSwitchItem>
            <DropdownMenuItem variant="destructive">Remove</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <Combobox defaultValue="Cherry">
          <ComboboxInput aria-label="Fruit" />
          <ComboboxContent>
            {FRUIT.map((name) => (
              <ComboboxItem key={name} value={name} disabled={name === "Banana"}>
                {name}
              </ComboboxItem>
            ))}
          </ComboboxContent>
        </Combobox>
      )}
    </div>,
  );
}
