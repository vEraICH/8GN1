import { useState, type FormEvent } from "react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  EmptyState,
  Field,
  Link,
  ShellActions,
  Textarea,
  useToast,
} from "@8gn1/ui";
import { LineChart, Series } from "@8gn1/plugin-chart";
import {
  BILLING,
  formatDay,
  money,
  monthName,
  monthsWithUs,
  newId,
  STATUS,
  TODAY,
  type Customer,
} from "../model";
import { Page, Tiles } from "../parts";
import { navigate, useUnsaved } from "../router";
import { useStore } from "../store";

export default function CustomerPage({ customer: c }: { customer: Customer }) {
  const { people, me, updateCustomer } = useStore();
  const toast = useToast();
  const [ending, setEnding] = useState(false);
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState("");
  useUnsaved(note.trim() !== "");

  const personName = (id: string) => people.find((p) => p.id === id)?.name ?? "Nobody";
  const months = monthsWithUs(c);
  // Newest first; of two on one day, the one added later.
  const notes = [...c.notes].reverse().sort((a, b) => b.date.localeCompare(a.date));

  const setStatus = (status: Customer["status"], message: string) => {
    const before = c.status;
    updateCustomer(c.id, (x) => ({ ...x, status }));
    toast({
      title: message,
      variant: "ok",
      action: {
        label: "Undo",
        // A contract that has been ended since stays ended.
        onClick: () => updateCustomer(c.id, (x) => (x.status === "ended" ? x : { ...x, status: before })),
      },
    });
  };

  const addNote = (event: FormEvent) => {
    event.preventDefault();
    const text = note.trim();
    if (!text) {
      setNoteError("Write the note first.");
      return;
    }
    updateCustomer(c.id, (x) => ({ ...x, notes: [...x.notes, { id: newId(), date: TODAY, authorId: me.id, text }] }));
    setNote("");
    setNoteError("");
    toast({ title: "Note added", variant: "ok" });
  };

  const details: [string, string][] = [
    ["City", c.city || "—"],
    ["Country", c.country || "—"],
    ["Looked after by", personName(c.ownerId)],
    ["Contract started", formatDay(c.startDate)],
    ...(c.endDate ? ([["Contract ended", formatDay(c.endDate)]] as [string, string][]) : []),
    ["Billed", BILLING[c.billing]],
    ["Invoices by email", c.invoiceByEmail ? c.invoiceEmail : "No"],
  ];

  return (
    <Page
      trail={[{ name: "Customers", href: "#/customers" }, { name: c.name }]}
      actions={
        <ShellActions>
          {c.status !== "ended" && (
            <Button variant="destructive" onClick={() => setEnding(true)}>
              End contract
            </Button>
          )}
          {c.status === "active" && (
            <Button variant="secondary" onClick={() => setStatus("on-hold", "Customer put on hold")}>
              Put on hold
            </Button>
          )}
          {c.status === "on-hold" && (
            <Button variant="secondary" onClick={() => setStatus("active", "Customer is active again")}>
              Make active
            </Button>
          )}
          <Button onClick={() => navigate(`/customers/${c.id}/edit`)}>Edit</Button>
        </ShellActions>
      }
    >
      <div className="flex flex-wrap items-center gap-3">
        {/* 8gn1: breaks rules.md, "do not write it again in the page" -- the bar cuts a long name off, and here it is read whole, beside the status */}
        <h2 className="text-heading role-strong wrap-anywhere">{c.name}</h2>
        <Badge tone={STATUS[c.status].tone}>{STATUS[c.status].label}</Badge>
      </div>

      <Tiles
        tiles={[
          { label: "Machines", value: String(c.machines) },
          { label: "Monthly fee", value: money(c.monthlyFee) },
          {
            label: c.status === "ended" ? "Months they were with us" : "Months with us",
            value: months === null ? "—" : String(months),
          },
        ]}
      />

      <Card>
        <CardContent className="pt-3.5">
          {c.fees.length === 0 ? (
            <EmptyState title="No fees recorded yet" />
          ) : (
            <LineChart
              data={c.fees.map((f) => ({ month: monthName(f.month), fee: f.amount }))}
              x="month"
              label="Fee paid, last twelve months"
              format={money}
              size="sm"
              fromZero
            >
              <Series field="fee" label="Fee" />
            </LineChart>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <section className="flex flex-col gap-2">
          <h2 className="text-title role-strong">Contacts</h2>
          <Card>
            <CardContent className="pt-3.5">
              {c.contacts.length === 0 ? (
                <EmptyState compact title="No contacts yet" />
              ) : (
                <ul className="flex flex-col gap-4 wrap-anywhere">
                  {c.contacts.map((k) => (
                    <li key={k.id} className="flex flex-col items-start gap-1">
                      <span className="text-body role-strong">{k.name}</span>
                      <span className="text-small role-subtle">{k.role}</span>
                      <span className="text-body role-default">
                        <Link href={`mailto:${k.email}`}>{k.email}</Link>
                      </span>
                      <span className="text-body role-default">
                        <Link href={`tel:${k.phone.replace(/\s/g, "")}`}>{k.phone}</Link>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-title role-strong">Contract</h2>
          <Card>
            <CardContent className="pt-3.5">
              <dl className="grid grid-cols-1 gap-x-4 gap-y-2 wrap-anywhere sm:grid-cols-2">
                {details.map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-small role-subtle">{label}</dt>
                    <dd className="text-body role-default">{value}</dd>
                  </div>
                ))}
                <div className="sm:col-span-2">
                  <dt className="text-small role-subtle">Note about the contract</dt>
                  <dd className="text-body role-default whitespace-pre-wrap">{c.contractNote || "—"}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </section>
      </div>

      <section className="flex max-w-3xl flex-col gap-3">
        <h2 className="text-title role-strong">Notes</h2>
        <form onSubmit={addNote} noValidate className="flex flex-col items-start gap-2">
          <div className="w-full">
            <Field label="New note" htmlFor="note" error={noteError || undefined}>
              <Textarea
                id="note"
                rows={3}
                value={note}
                aria-invalid={noteError ? true : undefined}
                onChange={(e) => {
                  setNote(e.target.value);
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
          <ul className="flex flex-col gap-3">
            {notes.map((n) => (
              <li key={n.id} className="flex flex-col gap-1 wrap-anywhere">
                <span className="text-small role-subtle">
                  {formatDay(n.date)} · {personName(n.authorId)}
                </span>
                <span className="text-body role-default whitespace-pre-wrap">{n.text}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={ending}
        onOpenChange={setEnding}
        title={`End the contract with ${c.name}?`}
        description="This cannot be undone. The customer is marked as ended for good and cannot be made active or put on hold again. Their contacts, notes and fee history are kept."
        confirmLabel="End contract"
        onConfirm={() => {
          updateCustomer(c.id, (x) => ({ ...x, status: "ended", endDate: TODAY }));
          setEnding(false);
          toast({ title: "Contract ended", variant: "ok" });
        }}
      />
    </Page>
  );
}
