import { Button, Popover, PopoverContent, PopoverTrigger } from "@8gn1/ui";

const vessels = Array.from({ length: 60 }, (_, i) => `Vessel ${i + 1}, waiting since ${6 + (i % 12)}:00`);
const notes = Array.from({ length: 40 }, (_, i) => `Note ${i + 1}: shore power checked, lines in order.`);

export default function App() {
  return (
    <div className="p-4">
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="secondary">Waiting vessels</Button>
        </PopoverTrigger>
        <PopoverContent aria-label="Waiting vessels" className="flex w-72 flex-col gap-2 p-3">
          <p className="text-body role-strong">Waiting for a berth</p>
          <ul className="min-h-0 flex-1 overflow-auto text-body">
            {vessels.map((vessel) => (
              <li key={vessel} className="py-1">
                {vessel}
              </li>
            ))}
          </ul>
        </PopoverContent>
      </Popover>
      <div className="mt-4 space-y-3">
        {notes.map((note) => (
          <p key={note} className="text-body">
            {note}
          </p>
        ))}
      </div>
    </div>
  );
}
