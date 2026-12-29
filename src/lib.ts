import data from "./data.json";

export type Status = "active" | "on-hold" | "ended";
export type Billing = "monthly" | "quarterly" | "yearly";
export type Contact = { id: string; name: string; role: string; email: string; phone: string };
export type Note = { id: string; date: string; authorId: string; text: string };
export type Customer = {
  id: string;
  name: string;
  city: string;
  country: string;
  status: Status;
  ownerId: string;
  machines: number;
  monthlyFee: number;
  startDate: string;
  /** Set when a contract is ended in the app. The data has no such field for older ones. */
  endDate?: string;
  billing: Billing;
  invoiceByEmail: boolean;
  invoiceEmail: string;
  contractNote: string;
  contacts: Contact[];
  notes: Note[];
  fees: { month: string; amount: number }[];
};

export const TODAY = data.today;
export const THIS_MONTH = TODAY.slice(0, 7);
export const SIGNED_IN = data.signedInId;

export const STATUS_LABEL: Record<Status, string> = { active: "Active", "on-hold": "On hold", ended: "Ended" };
export const BILLING_LABEL: Record<Billing, string> = {
  monthly: "Every month",
  quarterly: "Every quarter",
  yearly: "Every year",
};

/** The last twelve months, oldest first, ending with today's. */
export const MONTHS: string[] = Array.from({ length: 12 }, (_, i) => {
  const [y, m] = THIS_MONTH.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 - (11 - i), 1)).toISOString().slice(0, 7);
});

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const monthFormat = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
export const formatDate = (iso: string) => dateFormat.format(new Date(iso));
export const formatMonth = (month: string) => monthFormat.format(new Date(`${month}-01`));

export function euro(n: number) {
  const digits = Number.isInteger(n) ? 0 : 2;
  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n);
}

export const feeIn = (c: Customer, month: string) => c.fees.find((f) => f.month === month)?.amount;

/** This month follows the contract as it stands. Earlier months are a record and never change. */
export function withCurrentFee(c: Customer): Customer {
  const charged = c.status === "active" && c.startDate.slice(0, 7) <= THIS_MONTH;
  const fees = c.fees.filter((f) => f.month !== THIS_MONTH);
  return { ...c, fees: [...fees, { month: THIS_MONTH, amount: charged ? c.monthlyFee : 0 }] };
}

/** Whole months from the start to today, or to the end of the contract. Null when the end is not known. */
export function monthsWithUs(c: Customer): number | null {
  let end = c.endDate ?? TODAY;
  if (c.status === "ended" && !c.endDate) {
    // Older ended contracts carry no date: they ran to the end of the last month that was paid.
    const last = [...c.fees].reverse().find((f) => f.amount > 0);
    if (!last) return null;
    const [y, m] = last.month.split("-").map(Number);
    end = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  }
  const [sy, sm, sd] = c.startDate.split("-").map(Number);
  const [ey, em, ed] = end.split("-").map(Number);
  return Math.max(0, (ey - sy) * 12 + (em - sm) - (ed < sd ? 1 : 0));
}

export const looksLikeEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
