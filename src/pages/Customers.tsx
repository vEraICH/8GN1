import {
  Button,
  EmptyState,
  Field,
  Input,
  SegmentedButton,
  SegmentedControl,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@8gn1/ui";
import { euro, STATUS_LABEL } from "../lib";
import { linkClass, PageHeader, StatusLabel } from "../parts";
import { useStore, type Sort, type StatusFilter } from "../store";

const FILTERS: StatusFilter[] = ["all", "active", "on-hold", "ended"];

export default function Customers() {
  const { customers, list, setList, personName } = useStore();
  const query = list.search.trim().toLocaleLowerCase();
  const direction = list.sort === "fee-desc" ? -1 : list.sort === "fee-asc" ? 1 : 0;
  const shown = customers
    .filter((c) => (list.status === "all" || c.status === list.status) && c.name.toLocaleLowerCase().includes(query))
    .sort((a, b) => direction * (a.monthlyFee - b.monthlyFee) || a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader title="Customers">
        <Button asChild>
          <a href="#/customers/new">Add customer</a>
        </Button>
      </PageHeader>

      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-64">
          <Field htmlFor="search" label="Search by name">
            <Input id="search" type="search" value={list.search} onChange={(e) => setList({ ...list, search: e.target.value })} />
          </Field>
        </div>
        <SegmentedControl aria-label="Status">
          {FILTERS.map((f) => (
            <SegmentedButton key={f} active={list.status === f} onClick={() => setList({ ...list, status: f })}>
              {f === "all" ? "All" : STATUS_LABEL[f]}
            </SegmentedButton>
          ))}
        </SegmentedControl>
        <Field htmlFor="sort" label="Sort by">
          <Select id="sort" value={list.sort} onChange={(e) => setList({ ...list, sort: e.target.value as Sort })}>
            <option value="name">Name</option>
            <option value="fee-desc">Fee, highest first</option>
            <option value="fee-asc">Fee, lowest first</option>
          </Select>
        </Field>
      </div>

      <p className="text-xs text-muted" role="status">
        {shown.length} of {customers.length} customers
        <span className="md:hidden">. Swipe the table sideways to see every column.</span>
      </p>

      {shown.length === 0 ? (
        <div className="h-48">
          <EmptyState
            title="No customers match"
            hint="Try another name or status."
            action={
              <Button variant="secondary" size="sm" onClick={() => setList({ ...list, search: "", status: "all" })}>
                Clear search and status
              </Button>
            }
          />
        </div>
      ) : (
        <div className="rounded-lg bg-surface">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Machines</TableHead>
                <TableHead className="text-right">Monthly fee</TableHead>
                <TableHead>Looked after by</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">
                    <a className={`${linkClass} block min-w-36`} href={`#/customers/${c.id}`}>
                      {c.name}
                    </a>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-foreground-2">{c.city || "—"}</TableCell>
                  <TableCell>
                    <StatusLabel status={c.status} />
                  </TableCell>
                  <TableCell className="text-right text-foreground">{c.machines}</TableCell>
                  <TableCell className="text-right text-foreground">{euro(c.monthlyFee)}</TableCell>
                  <TableCell className="whitespace-nowrap text-foreground-2">{personName(c.ownerId)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
