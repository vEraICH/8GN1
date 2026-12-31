import { BarChart, Series } from "@8gn1/plugin-chart";
import { MarkdownEditor } from "@8gn1/plugin-markdown";
import { useState } from "react";
import data from "./data.json";

const { customers, tasks, today } = data as unknown as { customers?: { name: string }[]; tasks?: { title: string }[]; today: string };
const rows = customers?.map((c) => c.name) ?? tasks?.map((t) => t.title) ?? [];
const counts = [
  { kind: "Rows", count: rows.length },
  { kind: "Shown", count: 5 },
];

export default function App() {
  const [text, setText] = useState(rows[0] ?? "");
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 p-4">
      <h1 className="text-title font-semibold text-foreground">The data's day: {today}. The clock's: {new Date().toISOString().slice(0, 10)}.</h1>
      <BarChart data={counts} x="kind" label="Rows and rows shown">
        <Series field="count" label="Count" />
      </BarChart>
      <MarkdownEditor aria-label="Description" value={text} onChange={setText} />
    </main>
  );
}
