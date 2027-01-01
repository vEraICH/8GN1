import * as React from "react";
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@8gn1/ui";

/** The app's own tick. It draws nothing where the item is not the chosen one. */
function Tick({ on }: { on: boolean }) {
  return on ? (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M3 8.5l3.5 3.5L13 4.5" />
    </svg>
  ) : null;
}

const orders = [
  { key: "time", name: "Arrival time", detail: "The next boat first" },
  { key: "name", name: "Vessel name", detail: "From A to Z" },
];

export default function App() {
  const [order, setOrder] = React.useState("time");
  return (
    <div className="p-4">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary">Sort by</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {orders.map((one) => (
            <DropdownMenuItem key={one.key} detail={one.detail} onSelect={() => setOrder(one.key)}>
              <Tick on={order === one.key} />
              {one.name}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
