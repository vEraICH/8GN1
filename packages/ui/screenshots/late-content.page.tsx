import * as React from "react";
import { createRoot } from "react-dom/client";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "../src/components/dialog/dialog";
import { Combobox, ComboboxContent, ComboboxInput, ComboboxItem } from "../src/components/combobox/combobox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../src/components/dropdown-menu/dropdown-menu";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "../src/components/hover-card/hover-card";
import { Toast, ToastProvider, ToastTitle, ToastViewport } from "../src/components/toast/toast";
import { Popover, PopoverContent, PopoverTrigger } from "../src/components/popover/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../src/components/tooltip/tooltip";

// The page of late-content.spec.ts: every kind of panel with content that comes only when the test says so, and the app's
// own boundary around the whole page.

declare global {
  interface Window {
    come: Record<string, () => void>;
  }
}

/** A part whose code comes when `window.come[name]` is called. */
function late(name: string, Part: () => React.ReactNode) {
  return React.lazy(() => new Promise<{ default: () => React.ReactNode }>((done) => ((window.come ??= {})[name] = () => done({ default: Part }))));
}

const Words = late("words", () => <span>Late words</span>);
const Items = late("items", () => <DropdownMenuItem>Late item</DropdownMenuItem>);
const Form = late("form", () => <input aria-label="Late field" />);
const Choice = late("choice", () => <ComboboxItem value="b">Late choice</ComboboxItem>);
const Asked = late("asked", () => <input aria-label="Dialog field" />);
const More = late("more", () => <p>More words</p>);
const Said = late("said", () => <span>Late news</span>);
const Deeper = late("deeper", () => <p>Deeper words</p>);

/** A button in a panel that shows a part that loads late, with no transition and no boundary of its own. */
function ShowMore({ Part }: { Part: React.ComponentType }) {
  const [on, setOn] = React.useState(false);
  return (
    <>
      <button type="button" onClick={() => setOn(true)}>
        Show more
      </button>
      {on ? <Part /> : null}
    </>
  );
}

function Page() {
  return (
    <TooltipProvider>
      <p>The page</p>
      {[1, 2, 3, 4, 5].map((n) => (
        <Tooltip key={n}>
          <TooltipTrigger>{`Tool ${n}`}</TooltipTrigger>
          <TooltipContent>
            <Words />
          </TooltipContent>
        </Tooltip>
      ))}
      <HoverCard>
        <HoverCardTrigger asChild>
          <a href="#card">Card</a>
        </HoverCardTrigger>
        <HoverCardContent>
          <Words />
        </HoverCardContent>
      </HoverCard>
      <DropdownMenu>
        <DropdownMenuTrigger>Menu</DropdownMenuTrigger>
        <DropdownMenuContent>
          <Items />
        </DropdownMenuContent>
      </DropdownMenu>
      <Popover>
        <PopoverTrigger>Panel</PopoverTrigger>
        <PopoverContent aria-label="Filters">
          <Form />
        </PopoverContent>
      </Popover>
      <Popover>
        <PopoverTrigger>Panel with more</PopoverTrigger>
        <PopoverContent aria-label="With more">
          <input aria-label="First" />
          <ShowMore Part={More} />
        </PopoverContent>
      </Popover>
      <Combobox>
        <ComboboxInput aria-label="Fruit" />
        <ComboboxContent>
          <ComboboxItem value="a">Early choice</ComboboxItem>
          <Choice />
        </ComboboxContent>
      </Combobox>
      <Dialog>
        <DialogTrigger>Window</DialogTrigger>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Asked</DialogTitle>
          <Asked />
        </DialogContent>
      </Dialog>
      <Dialog>
        <DialogTrigger>Window with more</DialogTrigger>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>With more</DialogTitle>
          <input aria-label="Name" />
          <ShowMore Part={Deeper} />
        </DialogContent>
      </Dialog>
      <p>
        <button type="button">Elsewhere</button>
      </p>
    </TooltipProvider>
  );
}

/** Two toasts, and the words of the second come late. */
function Toasts() {
  const [on, setOn] = React.useState(false);
  return (
    <ToastProvider duration={60_000}>
      <p>The page</p>
      <button type="button" onClick={() => setOn(true)}>
        Tell
      </button>
      <Toast>
        <ToastTitle>Early news</ToastTitle>
      </Toast>
      {on && (
        <Toast>
          <ToastTitle>
            <Said />
          </ToastTitle>
        </Toast>
      )}
      <ToastViewport />
    </ToastProvider>
  );
}

export function draw(what?: "toasts") {
  createRoot(document.body.appendChild(document.createElement("div"))).render(
    <React.StrictMode>
      <React.Suspense fallback={<p>The app is loading</p>}>{what === "toasts" ? <Toasts /> : <Page />}</React.Suspense>
    </React.StrictMode>,
  );
}
