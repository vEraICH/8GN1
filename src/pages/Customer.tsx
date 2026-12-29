import { useState, type FormEvent } from "react";
import {
  BarChart,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  Field,
  Textarea,
  useToast,
} from "@8gn1/ui";
import { BILLING_LABEL, euro, feeIn, formatDate, formatMonth, MONTHS, monthsWithUs, THIS_MONTH, TODAY, withCurrentFee, type Customer } from "../lib";
import { ChartText, linkClass, PageHeader, Stat, StatusLabel } from "../parts";
import { useUnsavedChanges } from "../router";
import { useStore } from "../store";

export default function CustomerPage({ customer: c }: { customer: Customer }) {
  const { saveCustomer, undoStatus, personName, me } = useStore();
  const toast = useToast();
  const [ending, setEnding] = useState(false);
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState("");
  useUnsavedChanges(note.trim() !== "");

  const months = monthsWithUs(c);
  const notes = [...c.notes].sort((a, b) => b.date.localeCompare(a.date));
  const bars = MONTHS.map((month) => {
    const amount = feeIn(c, month);
    return {
      key: month,
      label: formatMonth(month),
      value: amount ?? 0,
      valueLabel: amount === undefined ? "No record" : euro(amount),
      muted: month === THIS_MONTH,
    };
  });
  const paid = bars.reduce((sum, b) => sum + b.value, 0);
  const contract = [
    ["City", c.city || "—"],
    ["Country", c.country || "—"],
    ["Looked after by", personName(c.ownerId)],
    ["Started", formatDate(c.startDate)],
    ["Billed", BILLING_LABEL[c.billing]],
    ["Invoices by email", c.invoiceByEmail ? c.invoiceEmail : "No"],
    ["About the contract", c.contractNote || "—"],
  ];

  function changeStatus(status: "active" | "on-hold") {
    saveCustomer(withCurrentFee({ ...c, status }));
    toast({
      title: status === "on-hold" ? `${c.name} is on hold` : `${c.name} is active again`,
      variant: "ok",
      action: { label: "Undo", onClick: () => undoStatus(c) },
    });
  }

  function end() {
    saveCustomer(withCurrentFee({ ...c, status: "ended", endDate: TODAY }));
    setEnding(false);
    toast({ title: `Contract with ${c.name} ended`, variant: "ok" });
  }

  function addNote(e: FormEvent) {
    e.preventDefault();
    if (!note.trim()) {
      setNoteError("Write the note first.");
      return;
    }
    const added = { id: `note-${Date.now()}`, date: TODAY, authorId: me.id, text: note.trim() };
    saveCustomer({ ...c, notes: [added, ...c.notes] });
    setNote("");
    toast({ title: "Note added", variant: "ok" });
  }

  return (
    <>
      <a className={linkClass} href="#/customers">
        ← All customers
      </a>
      <PageHeader title={c.name}>
        <StatusLabel status={c.status} />
      </PageHeader>

      <div className="flex flex-wrap items-center gap-2">
        <Button asChild>
          <a href={`#/customers/${c.id}/edit`}>Edit</a>
        </Button>
        {c.status === "ended" ? (
          <p className="text-sm text-foreground-2">
            This contract has ended{c.endDate ? ` on ${formatDate(c.endDate)}` : ""}. It cannot be started again.
          </p>
        ) : (
          <>
            <Button variant="outline" onClick={() => changeStatus(c.status === "active" ? "on-hold" : "active")}>
              {c.status === "active" ? "Put on hold" : "Make active again"}
            </Button>
            <Button variant="destructive" onClick={() => setEnding(true)}>
              End contract…
            </Button>
            <span className="text-xs text-muted">Ending cannot be undone.</span>
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="Machines" value={c.machines} />
        <Stat
          label="Monthly fee"
          value={euro(c.monthlyFee)}
          hint={c.status === "on-hold" ? "Not charged while on hold" : c.status === "ended" ? "No longer charged" : undefined}
        />
        <Stat label={c.status === "ended" ? "Months they were with us" : "Months with us"} value={months ?? "—"} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Fee over the last twelve months</CardTitle>
          <p className="text-xs text-muted">{euro(paid)} in total. The lighter bar is this month.</p>
        </CardHeader>
        <CardContent>
          <BarChart orientation="horizontal" bars={bars} label={`Fee by month, ${euro(paid)} in total over twelve months`} />
          <ChartText rows={bars} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Contract</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="flex flex-col gap-2 text-sm">
            {contract.map(([label, value]) => (
              <div key={label} className="flex flex-col sm:flex-row sm:gap-4">
                <dt className="text-muted sm:w-40 sm:shrink-0">{label}</dt>
                <dd className="min-w-0 whitespace-pre-wrap break-words text-foreground">{value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold text-foreground">Contacts</h2>
        {c.contacts.length === 0 ? (
          <EmptyState compact title="No contacts yet" />
        ) : (
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {c.contacts.map((k) => (
              <li key={k.id}>
                <Card>
                  <CardHeader>
                    <CardTitle>{k.name}</CardTitle>
                    <p className="text-xs text-muted">{k.role}</p>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-col items-start gap-1 text-sm">
                      <a className={`${linkClass} break-all`} href={`mailto:${k.email}`}>
                        {k.email}
                      </a>
                      <a className={linkClass} href={`tel:${k.phone.replace(/\s/g, "")}`}>
                        {k.phone}
                      </a>
                    </div>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold text-foreground">Our notes</h2>
        <form className="flex flex-col items-start gap-2" onSubmit={addNote} noValidate>
          <div className="w-full">
            <Field htmlFor="note" label="New note" error={noteError}>
              <Textarea
                id="note"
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
          <ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
            {notes.map((n) => (
              <li key={n.id} className="px-3 py-3">
                <p className="text-xs text-muted">
                  {formatDate(n.date)} · {personName(n.authorId)}
                </p>
                <p className="whitespace-pre-wrap break-words text-sm text-foreground">{n.text}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={ending}
        onOpenChange={setEnding}
        title={`End the contract with ${c.name}?`}
        description="This cannot be undone. The customer is marked Ended for good, and no fee counts from this month on."
        confirmLabel="End contract"
        onConfirm={end}
      />
    </>
  );
}
