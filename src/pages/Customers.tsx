import {
  Button,
  Density,
  EmptyState,
  Field,
  Input,
  Link,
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
import { money, statusDot, statusName } from "../format";
import { Page } from "../parts";
import { navigate } from "../router";
import { useStore, type Status } from "../store";

export type Filters = { search: string; status: Status | "all"; sort: "name" | "fee-high" | "fee-low" };
export const noFilters: Filters = { search: "", status: "all", sort: "name" };

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function Customers({ filters, setFilters }: { filters: Filters; setFilters: (next: Filters) => void }) {
  const { customers, people } = useStore();
  const shown = customers
    .filter((one) => filters.status === "all" || one.status === filters.status)
    .filter((one) => plain(one.name).includes(plain(filters.search.trim())))
    .sort((a, b) => {
      if (filters.sort === "fee-high") return b.monthlyFee - a.monthlyFee;
      if (filters.sort === "fee-low") return a.monthlyFee - b.monthlyFee;
      // By name, with ended contracts last.
      return Number(a.status === "ended") - Number(b.status === "ended") || a.name.localeCompare(b.name);
    });

  return (
    <Page
      title="Customers"
      actions={[
        <Button key="add" onClick={() => navigate("/customers/new")}>
          Add customer
        </Button>,
      ]}
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-full sm:w-72">
            <Field label="Search by name" htmlFor="search">
              <Input
                id="search"
                type="search"
                value={filters.search}
                onChange={(event) => setFilters({ ...filters, search: event.target.value })}
              />
            </Field>
          </div>
          <SegmentedControl aria-label="Status">
            {(["all", "active", "on-hold", "ended"] as const).map((status) => (
              <SegmentedButton
                key={status}
                active={filters.status === status}
                onClick={() => setFilters({ ...filters, status })}
              >
                {status === "all" ? "All" : statusName[status]}
              </SegmentedButton>
            ))}
          </SegmentedControl>
          <div className="w-full sm:w-56">
            <Field label="Sort by" htmlFor="sort">
              <Select
                id="sort"
                value={filters.sort}
                onChange={(event) => setFilters({ ...filters, sort: event.target.value as Filters["sort"] })}
              >
                <option value="name">Name</option>
                <option value="fee-high">Fee, highest first</option>
                <option value="fee-low">Fee, lowest first</option>
              </Select>
            </Field>
          </div>
        </div>
        <p className="text-small role-subtle" role="status">
          {shown.length} of {customers.length} customers
        </p>
      </div>

      {shown.length === 0 ? (
        <div className="grid h-64 w-full min-w-0">
          <EmptyState
            title="No customers match"
            hint="Try another name or status."
            action={
              <Button variant="secondary" size="sm" onClick={() => setFilters(noFilters)}>
                Clear search and status
              </Button>
            }
          />
        </div>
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
              {shown.map((one) => (
                <TableRow key={one.id}>
                  <TableCell className="min-w-56 role-default">
                    <Link href={`#/customers/${one.id}`}>{one.name}</Link>
                  </TableCell>
                  <TableCell className="whitespace-nowrap role-default">{one.city}</TableCell>
                  <TableCell className="whitespace-nowrap role-default">
                    <span className="inline-flex items-baseline gap-2">
                      <span aria-hidden="true" className={`size-2 shrink-0 self-center rounded-full ${statusDot[one.status]}`} />
                      {statusName[one.status]}
                    </span>
                  </TableCell>
                  <TableCell className="text-end role-default">{one.machines}</TableCell>
                  <TableCell className="text-end whitespace-nowrap role-default">{money(one.monthlyFee)}</TableCell>
                  <TableCell className="whitespace-nowrap role-default">
                    {people.find((person) => person.id === one.ownerId)?.name}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Density>
      )}
    </Page>
  );
}
