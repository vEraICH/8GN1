import * as React from "react";
import { InlineValue } from "../inline-value/inline-value";
import { PeoplePicker, type PickerGroups, type PickerPerson } from "./people-picker";

const me: PickerPerson = { id: "robin", name: "Robin Stone" };
const project: PickerPerson[] = [
  { id: "robin", name: "Robin Stone", detail: "Lead · 4 open" },
  { id: "noor", name: "Noor Salim", detail: "3 open", recent: true },
  { id: "kit", name: "Kit Marlow", detail: "1 open" },
];
const everyone: PickerPerson[] = [
  { id: "ada", name: "Ada Quill", detail: "Design" },
  { id: "sam", name: "Sam Okoro", detail: "Guest", canView: false, grantRole: "commenter" },
];
const names = new Map([...project, ...everyone].map((p) => [p.id, p.name]));

/** The app does the searching and builds the groups. This is the least it can do. */
function search(query: string): PickerGroups {
  const q = query.trim().toLowerCase();
  if (!q) return { me, project, everyone };
  const hit = (p: PickerPerson) => p.name.toLowerCase().includes(q);
  const found = everyone.filter(hit);
  return { me: null, project: project.filter(hit), everyone: found, open: { everyone: found.length > 0 } };
}

function Assignee({ start, startQuery = "", canGrantAccess = true }: { start: string | null; startQuery?: string; canGrantAccess?: boolean }) {
  const [value, setValue] = React.useState(start);
  const [query, setQuery] = React.useState(startQuery);
  const [open, setOpen] = React.useState(false);
  const name = value ? names.get(value)! : "Nobody";
  return (
    <div style={{ maxWidth: 220 }}>
      <PeoplePicker
        groups={search(query)}
        value={value}
        onChange={(id) => {
          setValue(id);
          setOpen(false);
        }}
        query={query}
        // The picker clears the search when it closes. The sample puts its starting search back when it opens.
        onQueryChange={setQuery}
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (o) setQuery(startQuery);
        }}
        viewerId={me.id}
        projectKey="Harbour"
        canGrantAccess={canGrantAccess}
      >
        <InlineValue aria-label={`Owner: ${name}`} data-sample-trigger="click" className={value ? undefined : "text-placeholder"}>
          {name}
        </InlineValue>
      </PeoplePicker>
    </div>
  );
}

/** Nobody chosen. Press the value: "Assign to me" and "Unassigned" come first, then the project's people, then everyone else, closed. */
export const unassigned = () => <Assignee start={null} />;

/** Someone chosen: their row has a tick. */
export const assigned = () => <Assignee start="noor" />;

/** Searching. The search runs across every group and opens the closed one when it has a match. Sam cannot see this project, and his row says so. */
export const searching = () => <Assignee start="noor" startQuery="o" />;

/** A search with no match. */
export const noMatch = () => <Assignee start="noor" startQuery="zz" />;
