// Everything the app knows, kept in memory while it is open.
import { createContext, useContext, useState, type ReactNode } from "react";
import data from "./data.json";

export type Status = "active" | "on-hold" | "ended";
export type Billing = "monthly" | "quarterly" | "yearly";
export type Person = { id: string; name: string; email: string };
export type Contact = { id: string; name: string; role: string; email: string; phone: string };
export type Note = { id: string; date: string; authorId: string; text: string };
/** `null`: we do not know what was paid that month. */
export type Fee = { month: string; amount: number | null };

export type CustomerFields = {
  name: string;
  city: string;
  country: string;
  status: Status;
  ownerId: string;
  machines: number;
  monthlyFee: number;
  startDate: string;
  billing: Billing;
  invoiceByEmail: boolean;
  invoiceEmail: string;
  contractNote: string;
};

export type Customer = CustomerFields & {
  id: string;
  contacts: Contact[];
  notes: Note[];
  fees: Fee[];
  /** Set when a contract is ended in the app. */
  endedOn?: string;
};

export type Settings = { emailWhenOnHold: boolean; weeklySummary: boolean; sounds: boolean };

export const today = data.today;
export const countries = data.countries;
export const plans = data.plans;
export const signedInId = data.signedInId;

const thisMonth = today.slice(0, 7);

/** This month's fee follows the customer's status and fee. Earlier months are history and stay. */
function billThisMonth(customer: Customer): Customer {
  const amount =
    customer.status === "active" && customer.startDate.slice(0, 7) <= thisMonth ? customer.monthlyFee : 0;
  return {
    ...customer,
    fees: customer.fees.map((fee) => (fee.month === thisMonth ? { ...fee, amount } : fee)),
  };
}

function useStoreValue() {
  const [customers, setCustomers] = useState(() => data.customers as Customer[]);
  const [people, setPeople] = useState<Person[]>(data.people);
  const [planId, setPlanId] = useState(data.currentPlanId);
  const [settings, setSettings] = useState<Settings>(data.settings);

  const change = (id: string, make: (customer: Customer) => Customer) =>
    setCustomers((all) => all.map((one) => (one.id === id ? make(one) : one)));

  return {
    customers,
    people,
    me: people.find((person) => person.id === signedInId)!,
    planId,
    setPlanId,
    settings,
    setSettings,

    addCustomer(fields: CustomerFields) {
      const id = `c-${crypto.getRandomValues(new Uint32Array(1))[0]}`;
      const fees = data.customers[0].fees.map(({ month }) => ({
        month,
        amount: month < fields.startDate.slice(0, 7) ? 0 : null,
      }));
      const customer = billThisMonth({
        ...fields,
        id,
        fees,
        contacts: [],
        notes: [],
        endedOn: fields.status === "ended" ? today : undefined,
      });
      setCustomers((all) => [...all, customer]);
      return id;
    },

    updateCustomer(id: string, fields: Partial<CustomerFields>) {
      change(id, (old) => {
        const next: Customer = { ...old, ...fields };
        if (next.status === "ended" && old.status !== "ended") next.endedOn = today;
        const moneyChanged =
          next.status !== old.status || next.monthlyFee !== old.monthlyFee || next.startDate !== old.startDate;
        return moneyChanged ? billThisMonth(next) : next;
      });
    },

    /** Puts a customer back as they were, for Undo. Notes added since are kept. */
    restoreStatus(before: Customer) {
      change(before.id, (now) =>
        now.status === "ended" ? now : { ...now, status: before.status, fees: before.fees },
      );
    },

    addNote(customerId: string, text: string) {
      change(customerId, (old) => ({
        ...old,
        notes: [...old.notes, { id: `n-${old.notes.length}-${Date.now()}`, date: today, authorId: signedInId, text }],
      }));
    },

    updateMe(fields: Pick<Person, "name" | "email">) {
      setPeople((all) => all.map((one) => (one.id === signedInId ? { ...one, ...fields } : one)));
    },
  };
}

const Store = createContext<ReturnType<typeof useStoreValue> | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  return <Store.Provider value={useStoreValue()}>{children}</Store.Provider>;
}

export const useStore = () => useContext(Store)!;
