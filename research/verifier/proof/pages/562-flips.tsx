import { Button, Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, DialogClose, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@8gn1/ui";

const calls = Array.from({ length: 14 }, (_, i) => ({ vessel: `Vessel ${i + 1}`, berth: `Berth ${1 + (i % 9)}`, time: `${6 + (i % 14)}:00` }));
const lines = Array.from({ length: 12 }, (_, i) => `Line ${i + 1}: the lines are made fast and the gangway is out.`);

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
            <DialogDescription>In order of arrival.</DialogDescription>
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
