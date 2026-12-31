import { createContext, useContext, useState } from "react";
import { INITIAL, SIGNED_IN, type Customer, type Person, type Settings, type Status } from "./model";

export type ListView = { search: string; status: Status | "all"; sort: "name" | "fee-high" | "fee-low" };

/** Everything the app keeps while it is open. Nothing is sent to a server. */
export function useAppState() {
  const [customers, setCustomers] = useState(INITIAL.customers);
  const [people, setPeople] = useState(INITIAL.people);
  const [planId, setPlanId] = useState(INITIAL.planId);
  const [settings, setSettings] = useState<Settings>(INITIAL.settings);
  const [view, setView] = useState<ListView>({ search: "", status: "all", sort: "name" });

  return {
    customers,
    people,
    me: people.find((p) => p.id === SIGNED_IN) as Person,
    planId,
    setPlanId,
    settings,
    setSettings,
    view,
    setView,
    updateCustomer: (id: string, change: (c: Customer) => Customer) =>
      setCustomers((all) => all.map((c) => (c.id === id ? change(c) : c))),
    addCustomer: (customer: Customer) => setCustomers((all) => [...all, customer]),
    updatePerson: (person: Person) => setPeople((all) => all.map((p) => (p.id === person.id ? person : p))),
  };
}

export const StoreContext = createContext<ReturnType<typeof useAppState> | null>(null);
export const useStore = () => useContext(StoreContext)!;
