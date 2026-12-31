import {
  Badge,
  Button,
  Density,
  EmptyState,
  Field,
  Input,
  Link,
  SegmentedButton,
  SegmentedControl,
  Select,
  ShellActions,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@8gn1/ui";
import { money, STATUS, type Status } from "../model";
import { Page } from "../parts";
import { navigate } from "../router";
import { useStore, type ListView } from "../store";

const FILTERS: (Status | "all")[] = ["all", "active", "on-hold", "ended"];

export default function Customers() {
  const { customers, people, view, setView } = useStore();
  const ownerName = (id: string) => people.find((p) => p.id === id)?.name ?? "Nobody";

  const words = view.search.trim().toLocaleLowerCase();
  const shown = customers
    .filter((c) => view.status === "all" || c.status === view.status)
    .filter((c) => c.name.toLocaleLowerCase().includes(words))
    .sort((a, b) => {
      const byName = a.name.localeCompare(b.name);
      if (view.sort === "fee-high") return b.monthlyFee - a.monthlyFee || byName;
      if (view.sort === "fee-low") return a.monthlyFee - b.monthlyFee || byName;
      return byName;
    });

  return (
    <Page
      trail={[{ name: "Customers" }]}
      actions={
        <ShellActions>
          <Button onClick={() => navigate("/customers/new")}>Add customer</Button>
        </ShellActions>
      }
    >
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-72">
          <Field label="Search by name" htmlFor="search">
            <Input
              id="search"
              type="search"
              value={view.search}
              onChange={(e) => setView({ ...view, search: e.target.value })}
            />
          </Field>
        </div>
        <SegmentedControl aria-label="Status">
          {FILTERS.map((status) => (
            <SegmentedButton key={status} active={view.status === status} onClick={() => setView({ ...view, status })}>
              {status === "all" ? "All" : STATUS[status].label}
            </SegmentedButton>
          ))}
        </SegmentedControl>
        <div className="w-full sm:w-60">
          <Field label="Sort" htmlFor="sort">
            <Select
              id="sort"
              value={view.sort}
              onChange={(e) => setView({ ...view, sort: e.target.value as ListView["sort"] })}
            >
              <option value="name">By name</option>
              <option value="fee-high">Fee, highest first</option>
              <option value="fee-low">Fee, lowest first</option>
            </Select>
          </Field>
        </div>
      </div>

      <p className="text-small role-subtle" role="status">
        {shown.length} of {customers.length} customers
      </p>

      {shown.length === 0 ? (
        <EmptyState
          title="No customers match"
          hint="Try another name or status."
          action={
            <Button variant="secondary" size="sm" onClick={() => setView({ ...view, search: "", status: "all" })}>
              Clear search and status
            </Button>
          }
        />
      ) : (
        <Density value="compact">
          <Table aria-label="Customers">
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-end">Machines</TableHead>
                <TableHead className="text-end">Monthly fee</TableHead>
                <TableHead>Looked after by</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((c) => (
                <TableRow key={c.id}>
                  {/* 8gn1: breaks table.md, rule 5 -- some company names are very long, and on one line would push every other column off the screen */}
                  <TableCell className="role-default">
                    <div className="min-w-48 max-w-96">
                      <Link href={`#/customers/${c.id}`}>{c.name}</Link>
                    </div>
                  </TableCell>
                  <TableCell className="role-default whitespace-nowrap">{c.city || "—"}</TableCell>
                  <TableCell className="role-default whitespace-nowrap">
                    <Badge tone={STATUS[c.status].tone}>{STATUS[c.status].label}</Badge>
                  </TableCell>
                  <TableCell className="role-default text-end">{c.machines}</TableCell>
                  <TableCell className="role-default text-end">{money(c.monthlyFee)}</TableCell>
                  <TableCell className="role-subtle whitespace-nowrap">{ownerName(c.ownerId)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Density>
      )}
    </Page>
  );
}
