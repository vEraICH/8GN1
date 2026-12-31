import * as React from "react";
import { AvatarStack, Card, CardContent, CardDescription, CardHeader, CardTitle, Checkbox, Progress, Switch, Tabs, TabsContent, TabsList, TabsTrigger } from "@8gn1/ui";

const jobs = ["Check the mooring lines on the north quay", "Refill the fuel dock", "Read the tide gauge", "Lock the dry dock gate"];

const arrivals = [
  { time: "09:20", boat: "Little Wren", berth: "South quay 1" },
  { time: "13:45", boat: "Sandpiper", berth: "North quay 7" },
];
const departures = [{ time: "11:00", boat: "Tern", berth: "Fuel dock" }];

const Boats = ({ list }: { list: typeof arrivals }) => (
  <ul className="grid gap-2 pt-3">
    {list.map((b) => (
      <li key={b.boat} className="flex items-baseline gap-3 text-small">
        <span className="tabular-nums text-muted">{b.time}</span>
        <span className="font-medium text-foreground">{b.boat}</span>
        <span className="ml-auto text-neutral-text">{b.berth}</span>
      </li>
    ))}
  </ul>
);

/** A day at a glance: what is done, what is coming, and who is on duty. */
export function Today() {
  const [done, setDone] = React.useState([jobs[0]!]);
  const [warn, setWarn] = React.useState(true);
  return (
    <div className="grid gap-4">
      <h3 className="text-title font-semibold text-foreground">Today in the harbour</h3>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Jobs</CardTitle>
            <CardDescription>
              {done.length} of {jobs.length} done
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Progress aria-label="Jobs done" value={(done.length / jobs.length) * 100} />
            <ul className="grid gap-2 pt-4">
              {jobs.map((job) => (
                <li key={job}>
                  <label className="flex items-center gap-2 text-small text-foreground">
                    <Checkbox checked={done.includes(job)} onChange={(e) => setDone(e.target.checked ? [...done, job] : done.filter((d) => d !== job))} />
                    {job}
                  </label>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Boats</CardTitle>
            <CardDescription>What the quays can expect</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="arrivals">
              <TabsList aria-label="Boats today">
                <TabsTrigger value="arrivals">Arrivals</TabsTrigger>
                <TabsTrigger value="departures">Departures</TabsTrigger>
              </TabsList>
              <TabsContent value="arrivals">
                <Boats list={arrivals} />
              </TabsContent>
              <TabsContent value="departures">
                <Boats list={departures} />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardContent className="pt-3.5">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-small">
            <span className="flex items-center gap-2 text-neutral-text">
              On duty
              <AvatarStack
                people={[
                  { id: "p1", name: "Robin Stone" },
                  { id: "p2", name: "Noor Salim" },
                  { id: "a1", name: "Harbour agent", kind: "agent" },
                ]}
              />
            </span>
            <span className="flex items-center gap-2 text-foreground">
              <Switch checked={warn} onCheckedChange={setWarn} label="Storm warnings" />
              <span aria-hidden="true">Storm warnings {warn ? "on" : "off"}</span>
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
