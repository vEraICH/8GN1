import { createRoot } from "react-dom/client";
import * as M from "../src/components/dropdown-menu/dropdown-menu";

// The page of menu-detail.spec.ts: one menu, open, with a detail in every place where one can go wrong.
const icon = (
  <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
    <path d="M4 12h16M12 4v16" />
  </svg>
);
const long = "Donaudampfschifffahrtsgesellschaftskapitaensmuetzenbandherstellerverzeichnis";

export function draw(theme: string) {
  document.documentElement.dataset.theme = theme;
  createRoot(document.getElementById("root")!).render(
    <div style={{ padding: 16 }}>
      <M.DropdownMenu defaultOpen>
        <M.DropdownMenuTrigger>Open</M.DropdownMenuTrigger>
        <M.DropdownMenuContent align="start">
          <M.DropdownMenuItem detail="A copy beside this one">
            {icon}Duplicate<span className="ms-auto">⇧ ⌘ D</span>
          </M.DropdownMenuItem>
          <M.DropdownMenuItem detail="Short">
            {icon}
            {long}
            <span className="ms-auto">⇧ ⌘ R</span>
          </M.DropdownMenuItem>
          <M.DropdownMenuItem detail={long}>Long word</M.DropdownMenuItem>
          <M.DropdownMenuSwitchItem checked onCheckedChange={() => {}} detail="A detail that goes on and on, far past what one short line of a menu can hold on any screen">
            Long detail
          </M.DropdownMenuSwitchItem>
          <M.DropdownMenuRadioGroup value="a">
            <M.DropdownMenuRadioItem value="a" detail="One row each" className="justify-between">
              Person<M.DropdownMenuItemIndicator>✓</M.DropdownMenuItemIndicator>
            </M.DropdownMenuRadioItem>
            <M.DropdownMenuRadioItem value="b" detail="One row each">
              <M.DropdownMenuItemIndicator>{icon}</M.DropdownMenuItemIndicator>Project
            </M.DropdownMenuRadioItem>
          </M.DropdownMenuRadioGroup>
          <M.DropdownMenuItem asChild detail="Opens the guide">
            <a href="#guide">Guide</a>
          </M.DropdownMenuItem>
          <M.DropdownMenuItem variant="destructive" detail="It cannot be undone">
            Delete
          </M.DropdownMenuItem>
        </M.DropdownMenuContent>
      </M.DropdownMenu>
    </div>,
  );
}
