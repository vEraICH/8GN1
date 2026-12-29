import { Button, Card, CardContent, CardTitle } from "@8gn1/ui";
import data from "./data.json";

const { customers, tasks, today } = data as unknown as { customers?: { name: string }[]; tasks?: { title: string }[]; today: string };
const rows = customers?.map((c) => c.name) ?? tasks?.map((t) => t.title) ?? [];

export default function App() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 p-4">
      <h1 className="text-xl font-semibold text-foreground">The data's day: {today}. The clock's: {new Date().toISOString().slice(0, 10)}.</h1>
      <Button asChild variant="secondary">
        <a href="#/settings">Settings</a>
      </Button>
      <Card>
        <CardContent>
          <h2 className="sr-only">All</h2>
          <CardTitle>{rows.length} rows</CardTitle>
          <ul>
            {rows.slice(0, 5).map((row) => (
              <li className="break-words text-foreground" key={row}>
                {row}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </main>
  );
}
