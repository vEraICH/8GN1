import { createRoot } from "react-dom/client";
import { Badge } from "../src/components/badge/badge";
import { Button } from "../src/components/button/button";
import { Shell, ShellBar, ShellMain, ShellNav, ShellNavGroup, ShellNavItem } from "../src/components/shell/shell";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../src/components/table/table";
import { Toast, ToastClose, ToastProvider, ToastTitle, ToastViewport } from "../src/components/toast/toast";
import { TooltipProvider } from "../src/components/tooltip/tooltip";

// The page of forced-kinds.spec.ts: each kind of Button beside plain words and in each of its states, a Badge in each
// tone, a toast in each, a table, and a shell with two groups.
const VARIANTS = ["primary", "destructive", "secondary", "outline", "ghost", "inline"] as const;
const TONES = ["neutral", "success", "warning", "danger", "accent"] as const;

function Kinds() {
  return (
    <div className="flex flex-col items-start gap-4 bg-background p-4">
      {VARIANTS.map((variant) => (
        <div key={variant} data-row={variant} className="flex items-center gap-4">
          <Button variant={variant}>Save</Button>
          <Button variant={variant}>Save</Button>
          <Button variant={variant} disabled>Save</Button>
          <Button variant={variant} loading>Save</Button>
          <span data-words="" className="text-body">Save</span>
        </div>
      ))}
      {(["ghost", "secondary", "outline"] as const).map((variant) => (
        <div key={variant} data-row={`switch-${variant}`} className="flex items-center gap-4">
          <Button variant={variant} pressed>Bold</Button>
          <Button variant={variant} pressed={false}>Bold</Button>
          <Button variant={variant} pressed disabled>Bold</Button>
          <Button variant={variant} pressed={false} disabled>Bold</Button>
          <Button variant={variant} pressed loading>Bold</Button>
          <Button variant={variant} pressed>
            <Badge>4</Badge>
          </Button>
        </div>
      ))}
      <div data-row="badges" className="flex items-center gap-4">
        {TONES.map((tone) => (
          <Badge key={tone} tone={tone}>Late</Badge>
        ))}
        <span data-words="" className="text-caption">Late</span>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Berth</TableHead>
            <TableHead>Ship</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>1</TableCell>
            <TableCell>Ardent</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>2</TableCell>
            <TableCell>Boreas</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  );
}

const Toasts = () => (
  <ToastProvider>
    {(["default", "ok", "warn", "danger", "danger"] as const).map((variant, i) => (
      <Toast key={i} variant={variant} duration={Infinity} data-tone={variant}>
        <ToastTitle>Saved</ToastTitle>
        <ToastClose />
      </Toast>
    ))}
    <ToastViewport />
  </ToastProvider>
);

const Frame = () => (
  <TooltipProvider>
    <Shell defaultNavFolded>
      <ShellNav label="Main">
        <ShellNavGroup label="Now">
          <ShellNavItem href="#tasks" icon={<Dot />}>Tasks</ShellNavItem>
        </ShellNavGroup>
        <ShellNavGroup label="Later">
          <ShellNavItem href="#plans" icon={<Dot />}>Plans</ShellNavItem>
        </ShellNavGroup>
      </ShellNav>
      <ShellBar>A bar</ShellBar>
      <ShellMain>
        A line.
        {/* A box with nothing in it: the control for a group's line. */}
        <div data-empty="" className="h-7 w-8" />
      </ShellMain>
    </Shell>
  </TooltipProvider>
);
const Dot = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <circle cx="12" cy="12" r="6" />
  </svg>
);

export function draw(what: "kinds" | "toasts" | "frame") {
  const root = document.body.appendChild(document.createElement("div"));
  createRoot(root).render(what === "kinds" ? <Kinds /> : what === "toasts" ? <Toasts /> : <Frame />);
}
