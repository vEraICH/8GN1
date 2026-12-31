import { Button, Popover, PopoverContent, PopoverTrigger } from "@8gn1/ui";

const columns = ["Vessel", "Destination", "Cargo", "Departure", "Responsible", "Terminal", "Captain", "Status"];
const rows = [
  ["Marigold", "Rotterdam", "Containers", "Tomorrow", "Lindholm", "Northern", "Okafor", "Loading"],
  ["Petrel", "Gothenburg", "Timber", "Thursday", "Sandberg", "Southern", "Marlowe", "Waiting"],
];

export default function App() {
  return (
    <div className="p-4">
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="secondary">Departures</Button>
        </PopoverTrigger>
        <PopoverContent aria-label="Departures" className="w-64 p-3">
          <table className="text-body">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column} className="p-1 text-start">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row[0]}>
                  {row.map((value) => (
                    <td key={value} className="p-1">
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </PopoverContent>
      </Popover>
    </div>
  );
}
