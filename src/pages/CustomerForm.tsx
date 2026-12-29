import { useState, type FormEvent, type ReactNode } from "react";
import { Button, Card, CardContent, CardFooter, Checkbox, ConfirmDialog, Field, Input, Select, Textarea, useToast } from "@8gn1/ui";
import data from "../data.json";
import {
  BILLING_LABEL,
  looksLikeEmail,
  SIGNED_IN,
  STATUS_LABEL,
  TODAY,
  withCurrentFee,
  type Billing,
  type Customer,
  type Status,
} from "../lib";
import { PageHeader } from "../parts";
import { useRouter, useUnsavedChanges } from "../router";
import { useStore } from "../store";

function startValues(c?: Customer) {
  return {
    name: c?.name ?? "",
    city: c?.city ?? "",
    country: c?.country ?? "",
    status: (c?.status ?? "active") as Status,
    ownerId: c?.ownerId ?? SIGNED_IN,
    machines: c ? String(c.machines) : "",
    monthlyFee: c ? String(c.monthlyFee) : "",
    startDate: c?.startDate ?? TODAY,
    billing: (c?.billing ?? "monthly") as Billing,
    invoiceByEmail: c?.invoiceByEmail ?? false,
    invoiceEmail: c?.invoiceEmail ?? "",
    contractNote: c?.contractNote ?? "",
  };
}
type Values = ReturnType<typeof startValues>;
type Errors = Partial<Record<keyof Values, string>>;
type TextKey = Exclude<keyof Values, "invoiceByEmail" | "status" | "billing">;

/** In the order of the form, so the first one found is the first on the page. */
function check(v: Values): Errors {
  const errors: Errors = {};
  const machines = Number(v.machines);
  const fee = Number(v.monthlyFee);
  if (!v.name.trim()) errors.name = "Enter the company name.";
  if (!v.machines || !Number.isInteger(machines) || machines < 1 || machines > 200)
    errors.machines = "Enter a whole number from 1 to 200.";
  if (!v.monthlyFee || !Number.isFinite(fee) || fee < 0) errors.monthlyFee = "Enter the fee in euro, 0 or more.";
  if (!v.startDate) errors.startDate = "Enter the day the contract started.";
  if (v.invoiceByEmail && !looksLikeEmail(v.invoiceEmail.trim()))
    errors.invoiceEmail = "Enter an email address, such as name@example.com.";
  return errors;
}

export default function CustomerForm({ customer }: { customer?: Customer }) {
  const { people, saveCustomer } = useStore();
  const { finish, back } = useRouter();
  const toast = useToast();
  const [initial] = useState(() => startValues(customer));
  const [values, setValues] = useState(initial);
  const [tried, setTried] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  useUnsavedChanges(JSON.stringify(values) !== JSON.stringify(initial));

  const errors = tried ? check(values) : {};
  const home = customer ? `/customers/${customer.id}` : "/customers";
  const wasEnded = customer?.status === "ended";
  const ends = values.status === "ended" && !wasEnded;
  const set = <K extends keyof Values>(key: K, value: Values[K]) => setValues((v) => ({ ...v, [key]: value }));

  /** What a text control needs: its id, its value and whether it is wrong. */
  const bind = (key: TextKey) => ({
    id: key,
    value: values[key],
    "aria-invalid": errors[key] ? true : undefined,
    onChange: (e: { target: { value: string } }) => set(key, e.target.value),
  });
  const field = (key: keyof Values, label: string, control: ReactNode, hint?: string) => (
    <Field htmlFor={key} label={label} error={errors[key]} hint={hint}>
      {control}
    </Field>
  );

  function save() {
    const id = customer?.id ?? `new-${Date.now()}`;
    let next: Customer = {
      contacts: [],
      notes: [],
      fees: [],
      ...customer,
      ...values,
      id,
      name: values.name.trim(),
      city: values.city.trim(),
      machines: Number(values.machines),
      monthlyFee: Number(values.monthlyFee),
      invoiceEmail: values.invoiceEmail.trim(),
    };
    if (ends) next.endDate = TODAY;
    // Only a change to what is charged touches this month's fee.
    const charged = (c: Customer) => `${c.status} ${c.monthlyFee} ${c.startDate}`;
    if (!customer || charged(customer) !== charged(next)) next = withCurrentFee(next);
    saveCustomer(next);
    toast({ title: `${next.name} saved`, variant: "ok" });
    finish(`/customers/${id}`);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    setTried(true);
    const first = Object.keys(check(values))[0];
    if (first) document.getElementById(first)?.focus();
    else if (ends) setConfirmEnd(true);
    else save();
  }

  return (
    <>
      <PageHeader title={customer ? `Edit ${customer.name}` : "Add customer"} />
      <form onSubmit={submit} noValidate className="max-w-2xl">
        <Card>
          <CardContent className="pt-3.5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">{field("name", "Company name (required)", <Input {...bind("name")} required />)}</div>
            {field("city", "City", <Input {...bind("city")} />)}
            {field(
              "country",
              "Country",
              <Select {...bind("country")} className="w-full">
                <option value="">Choose a country</option>
                {data.countries.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </Select>,
            )}
            {field(
              "status",
              "Status",
              <Select
                id="status"
                className="w-full"
                value={values.status}
                disabled={wasEnded}
                onChange={(e) => set("status", e.target.value as Status)}
              >
                {Object.entries(STATUS_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>,
              wasEnded ? "An ended contract cannot be started again." : ends ? "Ending cannot be undone once saved." : undefined,
            )}
            {field(
              "ownerId",
              "Looked after by",
              <Select {...bind("ownerId")} className="w-full">
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>,
            )}
            {field("machines", "Number of machines", <Input {...bind("machines")} type="number" inputMode="numeric" min={1} max={200} />)}
            {field("monthlyFee", "Monthly fee in euro", <Input {...bind("monthlyFee")} type="number" inputMode="decimal" min={0} />)}
            {field("startDate", "Contract started", <Input {...bind("startDate")} type="date" />)}
            {field(
              "billing",
              "Billed",
              <Select id="billing" className="w-full" value={values.billing} onChange={(e) => set("billing", e.target.value as Billing)}>
                {Object.entries(BILLING_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>,
            )}
            <label className="flex items-center gap-2 text-sm text-foreground sm:col-span-2">
              <Checkbox checked={values.invoiceByEmail} onChange={(e) => set("invoiceByEmail", e.target.checked)} />
              Send invoices by email
            </label>
            {values.invoiceByEmail ? (
              <div className="sm:col-span-2">
                {field("invoiceEmail", "Invoice email address (required)", <Input {...bind("invoiceEmail")} type="email" />)}
              </div>
            ) : null}
            <div className="sm:col-span-2">{field("contractNote", "About the contract", <Textarea {...bind("contractNote")} rows={5} />)}</div>
            </div>
          </CardContent>
          <CardFooter>
            <div className="flex gap-2">
              <Button type="submit">Save</Button>
              <Button type="button" variant="ghost" onClick={() => back(home)}>
                Cancel
              </Button>
            </div>
          </CardFooter>
        </Card>
      </form>
      <ConfirmDialog
        open={confirmEnd}
        onOpenChange={setConfirmEnd}
        title={`End the contract with ${values.name.trim()}?`}
        description="This cannot be undone. The customer is saved as Ended for good, and no fee counts from this month on."
        confirmLabel="End contract and save"
        onConfirm={() => {
          setConfirmEnd(false);
          save();
        }}
      />
    </>
  );
}
