import { Button, Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, DialogClose, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@8gn1/ui";

const calls = Array.from({ length: 3 }, (_, i) => ({ vessel: `Vessel ${i + 1}`, berth: `Berth ${1 + (i % 9)}`, time: `${6 + (i % 14)}:00` }));
const lines = Array.from({ length: 40 }, (_, i) => `Line ${i + 1}: the lines are made fast and the gangway is out.`);

export default function App() {
  return (
    <div className="p-4">
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="secondary">Today's calls</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Today's calls</DialogTitle>
            <DialogDescription>Every call that is expected today, in order of arrival. A vessel that is late stays in its place in the list until the harbour office has heard from it. The times are the harbour's own, and the berth may still change. Ask the office before you send a crew, and write any change down in the log.</DialogDescription>
          </DialogHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vessel</TableHead>
                <TableHead>Berth</TableHead>
                <TableHead>Time</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {calls.map((call) => (
                <TableRow key={call.vessel}>
                  <TableCell>{call.vessel}</TableCell>
                  <TableCell>{call.berth}</TableCell>
                  <TableCell>{call.time}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <DialogBody>
            {lines.map((line) => (
              <p key={line} className="text-body">
                {line}
              </p>
            ))}
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button>Done</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
