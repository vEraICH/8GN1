import { useState, type FormEvent } from "react";
import {
  Button,
  Checkbox,
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ConfirmDialog,
  DateField,
  Field,
  Input,
  NumberInput,
  PeopleGroup,
  PeoplePicker,
  Select,
  Textarea,
  useToast,
} from "@8gn1/ui";
import {
  BILLING,
  COUNTRIES,
  formatDay,
  isEmail,
  newId,
  STATUS,
  TODAY,
  type Billing,
  type Customer,
  type Status,
} from "../model";
import { Page } from "../parts";
import { clearDirty, useUnsaved } from "../router";
import { useStore } from "../store";

type Draft = {
  name: string;
  city: string;
  country: string | null;
  status: Status;
  ownerId: string | null;
  machines: string;
  monthlyFee: string;
  startDate: string;
  billing: Billing;
  invoiceByEmail: boolean;
  invoiceEmail: string;
  contractNote: string;
};

/** In the order of the form, so that the first one that is wrong gets the focus. */
const CHECKED = ["name", "ownerId", "machines", "monthlyFee", "startDate", "invoiceEmail"] as const;
type Errors = Partial<Record<(typeof CHECKED)[number], string>>;

function check(d: Draft): Errors {
  const errors: Errors = {};
  if (!d.name.trim()) errors.name = "Enter the company name.";
  if (!d.ownerId) errors.ownerId = "Choose who looks after them.";
  const machines = Number(d.machines);
  if (!d.machines || !Number.isInteger(machines) || machines < 1 || machines > 200)
    errors.machines = "Enter a whole number from 1 to 200.";
  const fee = Number(d.monthlyFee);
  if (!d.monthlyFee || !Number.isFinite(fee) || fee < 0) errors.monthlyFee = "Enter the fee in euro, 0 or more.";
  if (!d.startDate) errors.startDate = "Choose the day the contract started.";
  if (d.invoiceByEmail && !isEmail(d.invoiceEmail))
    errors.invoiceEmail = "Enter an email address, such as name@example.com.";
  return errors;
}

export default function CustomerForm({
  customer,
  leave,
}: {
  /** Left out for a new customer. */
  customer?: Customer;
  leave: (to: string) => void;
}) {
  const { me, people, addCustomer, updateCustomer } = useStore();
  const toast = useToast();
  const [initial] = useState<Draft>(() => ({
    name: customer?.name ?? "",
    city: customer?.city ?? "",
    country: customer?.country || null,
    status: customer?.status ?? "active",
    ownerId: customer?.ownerId ?? me.id,
    machines: String(customer?.machines ?? 1),
    monthlyFee: customer ? String(customer.monthlyFee) : "",
    startDate: customer?.startDate ?? TODAY,
    billing: customer?.billing ?? "monthly",
    invoiceByEmail: customer?.invoiceByEmail ?? false,
    invoiceEmail: customer?.invoiceEmail ?? "",
    contractNote: customer?.contractNote ?? "",
  }));
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [confirmEnd, setConfirmEnd] = useState(false);
  useUnsaved(JSON.stringify(draft) !== JSON.stringify(initial));

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };
  const invalid = (key: keyof Errors) => (errors[key] ? true : undefined);
  const ended = customer?.status === "ended";
  const newlyEnded = draft.status === "ended" && !ended;
  const back = customer ? `/customers/${customer.id}` : "/customers";

  const save = () => {
    const id = customer?.id ?? newId();
    const fields = {
      name: draft.name.trim(),
      city: draft.city.trim(),
      country: draft.country ?? "",
      status: draft.status,
      ownerId: draft.ownerId!,
      machines: Number(draft.machines),
      monthlyFee: Number(draft.monthlyFee),
      startDate: draft.startDate,
      billing: draft.billing,
      invoiceByEmail: draft.invoiceByEmail,
      invoiceEmail: draft.invoiceByEmail ? draft.invoiceEmail.trim() : "",
      contractNote: draft.contractNote.trim(),
      ...(newlyEnded ? { endDate: TODAY } : {}),
    };
    if (customer) updateCustomer(id, (c) => ({ ...c, ...fields }));
    else addCustomer({ id, ...fields, contacts: [], notes: [], fees: [] });
    clearDirty();
    toast({ title: customer ? "Changes saved" : "Customer saved", variant: "ok" });
    leave(`/customers/${id}`);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = check(draft);
    setErrors(found);
    const first = CHECKED.find((key) => found[key]);
    if (first) document.getElementById(first)?.focus();
    else if (newlyEnded) setConfirmEnd(true);
    else save();
  };

  return (
    <Page
      trail={[
        { name: "Customers", href: "#/customers" },
        ...(customer
          ? [{ name: customer.name, href: `#/customers/${customer.id}` }, { name: "Edit" }]
          : [{ name: "New customer" }]),
      ]}
    >
      <form onSubmit={submit} noValidate className="flex max-w-3xl flex-col gap-4">
        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Company name (required)" htmlFor="name" error={errors.name}>
              <Input
                id="name"
                required
                autoComplete="off"
                value={draft.name}
                aria-invalid={invalid("name")}
                onChange={(e) => set("name", e.target.value)}
              />
            </Field>
          </div>

          <Field label="City" htmlFor="city">
            <Input id="city" autoComplete="off" value={draft.city} onChange={(e) => set("city", e.target.value)} />
          </Field>
          <Field label="Country" htmlFor="country">
            <Combobox value={draft.country} onValueChange={(v) => set("country", v)}>
              <ComboboxInput id="country" placeholder="Type to find a country" />
              <ComboboxContent>
                <ComboboxEmpty>No country matches.</ComboboxEmpty>
                {COUNTRIES.map((country) => (
                  <ComboboxItem key={country} value={country}>
                    {country}
                  </ComboboxItem>
                ))}
              </ComboboxContent>
            </Combobox>
          </Field>

          <Field label="Status" htmlFor="status" hint={ended ? "An ended contract cannot be reopened." : undefined}>
            <Select
              id="status"
              disabled={ended}
              value={draft.status}
              onChange={(e) => set("status", e.target.value as Status)}
            >
              {Object.entries(STATUS).map(([value, s]) => (
                <option key={value} value={value}>
                  {s.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Looked after by" htmlFor="ownerId" error={errors.ownerId}>
            <PeoplePicker id="ownerId" value={draft.ownerId} onValueChange={(v) => set("ownerId", v)} me={me}>
              <PeopleGroup label="Another Coffee" people={people.filter((p) => p.id !== me.id)} />
            </PeoplePicker>
          </Field>

          <Field label="Number of machines (1 to 200)" htmlFor="machines" error={errors.machines}>
            <NumberInput
              id="machines"
              min={1}
              max={200}
              value={draft.machines}
              aria-invalid={invalid("machines")}
              onChange={(e) => set("machines", e.target.value)}
            />
          </Field>
          <Field label="Monthly fee (EUR)" htmlFor="monthlyFee" error={errors.monthlyFee}>
            <NumberInput
              id="monthlyFee"
              min={0}
              step="0.01"
              value={draft.monthlyFee}
              aria-invalid={invalid("monthlyFee")}
              onChange={(e) => set("monthlyFee", e.target.value)}
            />
          </Field>

          <Field label="Contract started" htmlFor="startDate" error={errors.startDate}>
            <DateField
              id="startDate"
              label="Contract started"
              value={draft.startDate}
              onValueChange={(v) => set("startDate", v)}
              format={formatDay}
            />
          </Field>
          <Field label="Billed" htmlFor="billing">
            <Select id="billing" value={draft.billing} onChange={(e) => set("billing", e.target.value as Billing)}>
              {Object.entries(BILLING).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>

          <div className="flex flex-col gap-3 sm:col-span-2">
            <label className="flex min-h-11 items-center gap-2 text-body role-default">
              <Checkbox checked={draft.invoiceByEmail} onChange={(e) => set("invoiceByEmail", e.target.checked)} />
              Send invoices by email
            </label>
            {draft.invoiceByEmail && (
              <Field label="Invoice email address (required)" htmlFor="invoiceEmail" error={errors.invoiceEmail}>
                <Input
                  id="invoiceEmail"
                  type="email"
                  required
                  value={draft.invoiceEmail}
                  aria-invalid={invalid("invoiceEmail")}
                  onChange={(e) => set("invoiceEmail", e.target.value)}
                />
              </Field>
            )}
          </div>

          <div className="sm:col-span-2">
            <Field label="Note about the contract" htmlFor="contractNote">
              <Textarea
                id="contractNote"
                rows={6}
                value={draft.contractNote}
                onChange={(e) => set("contractNote", e.target.value)}
              />
            </Field>
          </div>
        </div>

        <div className="flex gap-3">
          <Button type="submit">Save</Button>
          <Button type="button" variant="secondary" onClick={() => leave(back)}>
            Cancel
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={confirmEnd}
        onOpenChange={setConfirmEnd}
        title={`End the contract with ${draft.name.trim()}?`}
        description="This cannot be undone. Saving marks the customer as ended for good: they cannot be made active or put on hold again."
        confirmLabel="End contract and save"
        onConfirm={() => {
          setConfirmEnd(false);
          save();
        }}
      />
    </Page>
  );
}
