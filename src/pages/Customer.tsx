import { useState, type FormEvent } from "react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Density,
  EmptyState,
  Field,
  Link,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
  useToast,
} from "@8gn1/ui";
import { LineChart, Series } from "@8gn1/plugin-chart";
import { billingName, date, money, month, monthsWithUs, statusName, statusTone } from "../format";
import { Detail, NumberTiles, Page } from "../parts";
import { navigate, useUnsaved } from "../router";
import { useStore, type Customer as CustomerType } from "../store";

export function Customer({ customer }: { customer: CustomerType }) {
  const { people, updateCustomer, restoreStatus, addNote } = useStore();
  const toast = useToast();
  const [ending, setEnding] = useState(false);
  const [draft, setDraft] = useState("");
  const [noteError, setNoteError] = useState("");
  useUnsaved(draft.trim() !== "");

  const { id, name, status } = customer;
  const nameOf = (personId: string) => people.find((person) => person.id === personId)?.name ?? "Unknown";
  // Newest first. Of two notes from one day, the later one is first.
  const notes = [...customer.notes].reverse().sort((a, b) => b.date.localeCompare(a.date));

  function toggleHold() {
    const next = status === "on-hold" ? "active" : "on-hold";
    updateCustomer(id, { status: next });
    toast({
      title: next === "on-hold" ? `${name} is on hold` : `${name} is active again`,
      variant: "ok",
      action: { label: "Undo", onClick: () => restoreStatus(customer) },
    });
  }

  function saveNote(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim()) {
      setNoteError("Write the note first, then add it.");
      return;
    }
    addNote(id, draft.trim());
    setDraft("");
    toast({ title: "Note added", variant: "ok" });
  }

  const actions = [
    status !== "ended" && (
      <Button key="end" variant="destructive" onClick={() => setEnding(true)}>
        End contract
      </Button>
    ),
    status !== "ended" && (
      <Button key="hold" variant="secondary" onClick={toggleHold}>
        {status === "on-hold" ? "Take off hold" : "Put on hold"}
      </Button>
    ),
    <Button key="edit" onClick={() => navigate(`/customers/${id}/edit`)}>
      Edit
    </Button>,
  ];

  return (
    <Page title={name} parents={[{ name: "Customers", to: "/customers" }]} actions={actions}>
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="min-w-0 text-heading role-strong wrap-anywhere">{name}</h2>
        <Badge tone={statusTone[status]}>{statusName[status]}</Badge>
      </div>

      <NumberTiles
        columns={3}
        tiles={[
          { label: "Machines", value: customer.machines },
          { label: "Monthly fee", value: money(customer.monthlyFee) },
          { label: status === "ended" ? "Months they were with us" : "Months with us", value: monthsWithUs(customer) },
        ]}
      />

      <Card>
        <CardContent className="pt-3.5">
          <LineChart
            data={customer.fees.map((fee) => ({ month: month(fee.month), amount: fee.amount }))}
            x="month"
            label="Fee paid, by month"
            description="Euro, last twelve months"
            format={money}
            fromZero
            missingLabel="not recorded"
          >
            <Series field="amount" label="Fee" />
          </LineChart>
        </CardContent>
      </Card>

      <section className="flex flex-col gap-3">
        <h2 className="text-title role-strong">Contacts</h2>
        {customer.contacts.length === 0 ? (
          <EmptyState compact title="No contacts yet" />
        ) : (
          <Density value="compact">
            <Table aria-label="Contacts">
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customer.contacts.map((contact) => (
                  <TableRow key={contact.id}>
                    <TableCell className="whitespace-nowrap role-default">{contact.name}</TableCell>
                    <TableCell className="whitespace-nowrap role-default">{contact.role}</TableCell>
                    <TableCell className="whitespace-nowrap role-default">
                      <Link href={`mailto:${contact.email}`}>{contact.email}</Link>
                    </TableCell>
                    <TableCell className="whitespace-nowrap role-default">
                      <Link href={`tel:${contact.phone.replace(/\s/g, "")}`}>{contact.phone}</Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Density>
        )}
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Contract</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Detail term="City">{customer.city || "Not given"}</Detail>
            <Detail term="Country">{customer.country || "Not given"}</Detail>
            <Detail term="Looked after by">{nameOf(customer.ownerId)}</Detail>
            <Detail term="Contract started">{date(customer.startDate)}</Detail>
            <Detail term="Billed">{billingName[customer.billing]}</Detail>
            <Detail term="Invoices by email">
              {customer.invoiceByEmail ? `Yes, to ${customer.invoiceEmail}` : "No"}
            </Detail>
            <div className="sm:col-span-2">
              <Detail term="About the contract">{customer.contractNote || "Nothing written"}</Detail>
            </div>
          </dl>
        </CardContent>
      </Card>

      <section className="flex flex-col gap-3">
        <h2 className="text-title role-strong">Our notes</h2>
        <form onSubmit={saveNote} noValidate className="flex flex-col items-start gap-2">
          <div className="w-full">
            <Field label="New note" htmlFor="note" error={noteError || undefined}>
              <Textarea
                id="note"
                className="w-full"
                rows={3}
                value={draft}
                aria-invalid={noteError ? true : undefined}
                onChange={(event) => {
                  setDraft(event.target.value);
                  setNoteError("");
                }}
              />
            </Field>
          </div>
          <Button type="submit" variant="secondary">
            Add note
          </Button>
        </form>
        {notes.length === 0 ? (
          <EmptyState compact title="No notes yet" />
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {notes.map((note) => (
              <li key={note.id} className="flex flex-col gap-1 py-3">
                <p className="text-small role-subtle">
                  {date(note.date)} · {nameOf(note.authorId)}
                </p>
                <p className="whitespace-pre-wrap wrap-anywhere">{note.text}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={ending}
        onOpenChange={setEnding}
        title={`End the contract with ${name}?`}
        description="This cannot be undone. The customer is marked as ended for good, and nothing more is billed, this month included. Their details and notes are kept."
        confirmLabel="End contract"
        onConfirm={() => {
          updateCustomer(id, { status: "ended" });
          setEnding(false);
          toast({ title: "Contract ended" });
        }}
      />
    </Page>
  );
}
