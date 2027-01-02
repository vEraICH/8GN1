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
  Radio,
  RadioGroup,
  Select,
  Textarea,
  useToast,
} from "@8gn1/ui";
import { billingName, date, looksLikeEmail, statusName } from "../format";
import { Page } from "../parts";
import { finish, navigate, useUnsaved } from "../router";
import { countries, useStore, type Billing, type Customer, type CustomerFields, type Status } from "../store";

// Numbers stay as typed text until they are saved.
type Values = Omit<CustomerFields, "machines" | "monthlyFee"> & { machines: string; monthlyFee: string };
type Errors = Partial<Record<keyof Values, string>>;

function check(values: Values): Errors {
  const errors: Errors = {};
  const machines = Number(values.machines);
  const fee = Number(values.monthlyFee);
  if (!values.name.trim()) errors.name = "Enter the company name.";
  if (!values.ownerId) errors.ownerId = "Choose who looks after them.";
  if (!values.machines || !Number.isInteger(machines) || machines < 1 || machines > 200)
    errors.machines = "Enter a whole number from 1 to 200.";
  if (!values.monthlyFee || !(fee >= 0)) errors.monthlyFee = "Enter the fee in euro, 0 or more.";
  if (!values.startDate) errors.startDate = "Pick the day the contract started.";
  if (values.invoiceByEmail && !looksLikeEmail(values.invoiceEmail))
    errors.invoiceEmail = "Enter an email address, such as name@example.com.";
  return errors;
}

/** The order of the fields on the page, to put the focus on the first that is wrong. */
const order = ["name", "ownerId", "machines", "monthlyFee", "startDate", "invoiceEmail"] as const;

export function CustomerForm({ customer }: { customer?: Customer }) {
  const { people, me, addCustomer, updateCustomer } = useStore();
  const toast = useToast();
  const [initial] = useState<Values>(() =>
    customer
      ? {
          name: customer.name,
          city: customer.city,
          country: customer.country,
          status: customer.status,
          ownerId: customer.ownerId,
          machines: String(customer.machines),
          monthlyFee: String(customer.monthlyFee),
          startDate: customer.startDate,
          billing: customer.billing,
          invoiceByEmail: customer.invoiceByEmail,
          invoiceEmail: customer.invoiceEmail,
          contractNote: customer.contractNote,
        }
      : {
          name: "",
          city: "",
          country: "",
          status: "active",
          ownerId: me.id,
          machines: "1",
          monthlyFee: "",
          startDate: "",
          billing: "monthly",
          invoiceByEmail: false,
          invoiceEmail: "",
          contractNote: "",
        },
  );
  const [values, setValues] = useState(initial);
  const [tried, setTried] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  useUnsaved(JSON.stringify(values) !== JSON.stringify(initial));

  const errors: Errors = tried ? check(values) : {};
  const set = <K extends keyof Values>(key: K, value: Values[K]) => setValues((old) => ({ ...old, [key]: value }));
  const invalid = (key: keyof Values) => (errors[key] ? true : undefined);
  const back = customer ? `/customers/${customer.id}` : "/customers";
  const ended = customer?.status === "ended";

  function save() {
    const fields: CustomerFields = {
      ...values,
      name: values.name.trim(),
      city: values.city.trim(),
      invoiceEmail: values.invoiceEmail.trim(),
      machines: Number(values.machines),
      monthlyFee: Number(values.monthlyFee),
    };
    let id = customer?.id;
    if (id) updateCustomer(id, fields);
    else id = addCustomer(fields);
    toast({ title: `${fields.name} was saved`, variant: "ok" });
    finish(`/customers/${id}`);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setTried(true);
    const wrong = check(values);
    const first = order.find((key) => wrong[key]);
    if (first) {
      document.getElementById(first)?.focus();
      return;
    }
    // Ending cannot be undone, so it is asked also when chosen here.
    if (values.status === "ended" && !ended) setConfirmEnd(true);
    else save();
  }

  return (
    <Page
      title={customer ? "Edit" : "Add customer"}
      parents={[
        { name: "Customers", to: "/customers" },
        ...(customer ? [{ name: customer.name, to: back }] : []),
      ]}
    >
      <form onSubmit={submit} noValidate className="flex w-full max-w-xl flex-col gap-4">
        <Field label="Company name (required)" htmlFor="name" error={errors.name}>
          <Input
            id="name"
            value={values.name}
            required
            aria-invalid={invalid("name")}
            onChange={(event) => set("name", event.target.value)}
          />
        </Field>
        <Field label="City" htmlFor="city">
          <Input id="city" value={values.city} onChange={(event) => set("city", event.target.value)} />
        </Field>
        <Field label="Country" htmlFor="country">
          <Combobox value={values.country || null} onValueChange={(next) => set("country", next ?? "")}>
            <ComboboxInput id="country" placeholder="Type to find a country" />
            <ComboboxContent>
              <ComboboxEmpty>No country matches.</ComboboxEmpty>
              {countries.map((country) => (
                <ComboboxItem key={country} value={country}>
                  {country}
                </ComboboxItem>
              ))}
            </ComboboxContent>
          </Combobox>
        </Field>
        <Field
          label="Status"
          htmlFor="status"
          hint={ended ? "This contract has ended. That cannot be undone." : "Ended cannot be undone."}
        >
          <Select
            id="status"
            value={values.status}
            disabled={ended}
            onChange={(event) => set("status", event.target.value as Status)}
          >
            {Object.entries(statusName).map(([value, words]) => (
              <option key={value} value={value}>
                {words}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Looked after by" htmlFor="ownerId" error={errors.ownerId}>
          <PeoplePicker
            id="ownerId"
            required
            aria-invalid={invalid("ownerId")}
            me={me}
            value={values.ownerId || null}
            onValueChange={(next) => set("ownerId", next ?? "")}
          >
            <PeopleGroup label="Our team" people={people.filter((person) => person.id !== me.id)} />
          </PeoplePicker>
        </Field>
        <Field label="Number of machines" htmlFor="machines" error={errors.machines}>
          <NumberInput
            id="machines"
            min={1}
            max={200}
            value={values.machines}
            aria-invalid={invalid("machines")}
            onChange={(event) => set("machines", event.target.value)}
          />
        </Field>
        <Field label="Monthly fee (EUR)" htmlFor="monthlyFee" error={errors.monthlyFee}>
          <NumberInput
            id="monthlyFee"
            min={0}
            step="0.01"
            value={values.monthlyFee}
            aria-invalid={invalid("monthlyFee")}
            onChange={(event) => set("monthlyFee", event.target.value)}
          />
        </Field>
        <Field label="Contract started" htmlFor="startDate" error={errors.startDate}>
          <DateField
            id="startDate"
            label="Contract started"
            value={values.startDate}
            format={date}
            emptyLabel="No date"
            aria-invalid={invalid("startDate")}
            onValueChange={(next) => set("startDate", next)}
          />
        </Field>
        <RadioGroup label="Billed" value={values.billing} onValueChange={(next) => set("billing", next as Billing)}>
          {Object.entries(billingName).map(([value, words]) => (
            <Radio key={value} value={value} label={words} />
          ))}
        </RadioGroup>
        <label className="flex min-h-11 items-center gap-2 sm:min-h-0">
          <Checkbox checked={values.invoiceByEmail} onChange={(event) => set("invoiceByEmail", event.target.checked)} />
          Send invoices by email
        </label>
        {values.invoiceByEmail && (
          <Field label="Invoice email address (required)" htmlFor="invoiceEmail" error={errors.invoiceEmail}>
            <Input
              id="invoiceEmail"
              type="email"
              required
              value={values.invoiceEmail}
              aria-invalid={invalid("invoiceEmail")}
              onChange={(event) => set("invoiceEmail", event.target.value)}
            />
          </Field>
        )}
        <Field label="Note about the contract" htmlFor="contractNote">
          <Textarea
            id="contractNote"
            className="w-full"
            rows={6}
            value={values.contractNote}
            onChange={(event) => set("contractNote", event.target.value)}
          />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button type="submit">Save</Button>
          <Button type="button" variant="secondary" onClick={() => navigate(back)}>
            Cancel
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={confirmEnd}
        onOpenChange={setConfirmEnd}
        title={`End the contract with ${values.name.trim()}?`}
        description="This cannot be undone. The customer is marked as ended for good, and nothing more is billed, this month included."
        confirmLabel="End contract and save"
        onConfirm={() => {
          setConfirmEnd(false);
          save();
        }}
      />
    </Page>
  );
}
