// A sketch for the owner's choice in #408. Plain markup with our classes, not the component: nothing leaves by itself,
// no button does anything, and no screen reader is thought of. ?way=A|B|failure|today&n=1|3&theme=light|dark
import * as React from "react";
import { createRoot } from "react-dom/client";
import { Badge, Button, cn, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, ToasterProvider, useToast } from "../../../packages/ui/src/index";
import "./sketch.css";

const query = new URLSearchParams(location.search);
const way = query.get("way") ?? "A";
const count = Number(query.get("n") ?? 3);
if (query.get("theme") === "dark") document.documentElement.dataset.theme = "dark";

type Message = { variant: "ok" | "danger" | "default"; title: string; description?: string; action?: string };
/** In the order they came: the last one is the newest. */
const messages: Message[] = [
  { variant: "default", title: "Harbour list exported", description: "The file is in your downloads. It holds every boat of this week, with its berth and its length." },
  { variant: "danger", title: "Could not save the tide table" },
  { variant: "ok", title: "Boat moved to berth 14", action: "Undo" },
];
const shown = messages.slice(-count);
const dot = { ok: "bg-success", danger: "bg-danger", default: "bg-primary" };

function Toast({ variant, title, description, action, className, behind }: Message & { className?: string; behind?: boolean }) {
  return (
    <li className={cn("corner-md border border-border bg-surface p-3 shadow-overlay", className)}>
      <div className={cn("grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 transition-opacity duration-[var(--duration-base)]", behind && "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100")}>
        <span className={cn("size-2 rounded-full", dot[variant])} />
        <span className="text-body role-strong">{title}</span>
        <span className="flex items-center gap-1.5">
          {action ? (
            <Button variant="secondary" size="sm">
              {action}
            </Button>
          ) : null}
          <Button variant="ghost" size="sm" iconOnly aria-label="Dismiss">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </Button>
        </span>
        {description ? <span className="col-start-2 col-end-4 text-small role-subtle">{description}</span> : null}
      </div>
    </li>
  );
}

/** Where they stand: at the right on a desk, over the whole width on a phone. The newest is nearest to the edge. */
const place = "fixed bottom-5 right-5 w-96 max-sm:inset-x-3 max-sm:bottom-3 max-sm:w-auto";

const List = () => (
  <ol className={cn(place, "flex flex-col gap-2.5")}>
    {shown.map((message) => (
      <Toast key={message.title} {...message} />
    ))}
  </ol>
);

/** Each one behind is as tall as the newest, a step narrower and a step higher, so that only its edge is seen. */
const behind = [
  "",
  "absolute inset-x-0 bottom-0 h-full -translate-y-2 scale-x-95 overflow-hidden",
  "absolute inset-x-0 bottom-0 h-full -translate-y-4 scale-x-90 overflow-hidden",
];
const opened = "group-hover:static group-hover:h-auto group-hover:translate-y-0 group-hover:scale-x-100 group-focus-within:static group-focus-within:h-auto group-focus-within:translate-y-0 group-focus-within:scale-x-100";
const Pile = () => (
  <ol className={cn(place, "group flex flex-col gap-2.5")} data-pile="">
    {shown.map((message, i) => {
      const depth = shown.length - 1 - i;
      return <Toast key={message.title} {...message} behind={depth > 0} className={cn("bg-surface", depth ? [behind[depth], opened] : "relative")} />;
    })}
  </ol>
);

/** The owner chose the pile. A failure is never hidden in it: it stays whole, just above, and only the others are piled. */
const Failure = () => {
  const piled = shown.filter((message) => message.variant !== "danger");
  return (
    <div className={cn(place, "flex flex-col")}>
      <ol className="flex flex-col gap-2.5">
        {shown.filter((message) => message.variant === "danger").map((message) => (
          <Toast key={message.title} {...message} />
        ))}
      </ol>
      {/* The edges stand out above the pile, so the space above it begins at the last edge. Open, it is the space of the list. */}
      <ol className={cn("group relative flex flex-col gap-2.5 hover:mt-2.5", piled.length > 2 ? "mt-6.5" : piled.length > 1 ? "mt-4.5" : "mt-2.5")} data-pile="">
        {piled.map((message, i) => {
          const depth = piled.length - 1 - i;
          return <Toast key={message.title} {...message} behind={depth > 0} className={cn("bg-surface", depth ? [behind[depth], opened] : "relative")} />;
        })}
      </ol>
    </div>
  );
};

function Today() {
  const toast = useToast();
  const sent = React.useRef(false);
  React.useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    for (const { action, ...message } of shown) toast({ ...message, action: action ? { label: action, onClick: () => {} } : undefined });
  }, [toast]);
  return null;
}

const boats = [
  ["Kittiwake", "12", "Moored", "neutral"],
  ["Sandpiper", "14", "Arriving", "accent"],
  ["Northern Light", "3", "Moored", "neutral"],
  ["Cormorant", "7", "Leaving", "warning"],
  ["Little Auk", "9", "Moored", "neutral"],
  ["Skylark", "21", "Moored", "neutral"],
  ["Grey Heron", "5", "Arriving", "accent"],
  ["Petrel", "18", "Moored", "neutral"],
  ["Dunlin", "2", "Leaving", "warning"],
  ["Turnstone", "11", "Moored", "neutral"],
] as const;
/** Something behind them, so that they are seen where they will stand. */
const Page = () => (
  <main className="mx-auto grid max-w-5xl gap-4 p-5">
    <h1 className="text-title role-strong">Harbour, this week</h1>
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Boat</TableHead>
          <TableHead>Berth</TableHead>
          <TableHead>State</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {boats.map(([name, berth, state, tone]) => (
          <TableRow key={name}>
            <TableCell>{name}</TableCell>
            <TableCell>{berth}</TableCell>
            <TableCell>
              <Badge tone={tone}>{state}</Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </main>
);

createRoot(document.getElementById("root")!).render(
  <ToasterProvider>
    <Page />
    {way === "today" ? <Today /> : way === "B" ? <Pile /> : way === "failure" ? <Failure /> : <List />}
  </ToasterProvider>,
);
