import { createContext, useContext, useState, type ReactNode } from "react";
import data from "./data.json";
import { SIGNED_IN, type Customer } from "./lib";

export type Settings = typeof data.settings;
export type StatusFilter = "all" | Customer["status"];
export type Sort = "name" | "fee-desc" | "fee-asc";

function useStoreValue() {
  const [customers, setCustomers] = useState(data.customers as Customer[]);
  const [people, setPeople] = useState(data.people);
  const [planId, setPlanId] = useState(data.currentPlanId);
  const [settings, setSettings] = useState<Settings>(data.settings);
  // Kept here so the list looks the same when you come back to it.
  const [list, setList] = useState({ search: "", status: "all" as StatusFilter, sort: "name" as Sort });

  return {
    customers,
    people,
    me: people.find((p) => p.id === SIGNED_IN)!,
    planId,
    settings,
    list,
    setList,
    setPlanId,
    setSettings,
    personName: (id: string) => people.find((p) => p.id === id)?.name ?? "Unknown",
    saveCustomer: (next: Customer) =>
      setCustomers((all) =>
        all.some((c) => c.id === next.id) ? all.map((c) => (c.id === next.id ? next : c)) : [...all, next],
      ),
    /** Undo a change of status. An ended contract stays ended: ending cannot be undone. */
    undoStatus: (before: Customer) =>
      setCustomers((all) =>
        all.map((c) =>
          c.id === before.id && c.status !== "ended" ? { ...c, status: before.status, fees: before.fees } : c,
        ),
      ),
    saveMe:(name: string, email: string) =>
      setPeople((all) => all.map((p) => (p.id === SIGNED_IN ? { ...p, name, email } : p))),
  };
}

const StoreContext = createContext<ReturnType<typeof useStoreValue> | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  return <StoreContext.Provider value={useStoreValue()}>{children}</StoreContext.Provider>;
}

export const useStore = () => useContext(StoreContext)!;
