import data from "./data.json";

export type Status = "active" | "on-hold" | "ended";
export type Billing = "monthly" | "quarterly" | "yearly";
export type Person = { id: string; name: string; email: string };
export type Contact = { id: string; name: string; role: string; email: string; phone: string };
export type Note = { id: string; date: string; authorId: string; text: string };
export type Fee = { month: string; amount: number };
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
  /** Set when a contract is ended in the app. The data has no such field. */
  endDate?: string;
  billing: Billing;
  invoiceByEmail: boolean;
  invoiceEmail: string;
  contractNote: string;
  contacts: Contact[];
  notes: Note[];
  fees: Fee[];
};
export type Settings = { emailWhenOnHold: boolean; weeklySummary: boolean; sounds: boolean };

export const TODAY: string = data.today;
export const THIS_MONTH = TODAY.slice(0, 7);
export const SIGNED_IN = data.signedInId;
export const COUNTRIES: string[] = data.countries;
export const PLANS = data.plans;
export const INITIAL = {
  customers: data.customers as Customer[],
  people: data.people as Person[],
  planId: data.currentPlanId,
  settings: data.settings as Settings,
};
/** The twelve months the data holds, oldest first. */
export const MONTHS: string[] = [
  ...new Set((data.customers as Customer[]).flatMap((c) => c.fees.map((f) => f.month))),
]
  .sort()
  .slice(-12);

export const STATUS: Record<Status, { label: string; tone: "success" | "warning" | "neutral" }> = {
  active: { label: "Active", tone: "success" },
  "on-hold": { label: "On hold", tone: "warning" },
  ended: { label: "Ended", tone: "neutral" },
};
export const BILLING: Record<Billing, string> = {
  monthly: "Every month",
  quarterly: "Every quarter",
  yearly: "Every year",
};

const eur = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
export const money = (n: number) => eur.format(n);

const asDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const formatDay = (iso: string) => {
  const d = asDate(iso);
  return Number.isNaN(d.getTime()) ? iso : day.format(d);
};
const shortMonth = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });
export const monthName = (month: string) => `${shortMonth.format(asDate(`${month}-01`))} ${month.slice(2, 4)}`;
const longMonth = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
export const monthLong = (month: string) => longMonth.format(asDate(`${month}-01`));

/** The day an ended contract stopped: as set in the app, or else the month after the last fee. */
function endOf(c: Customer): string | null {
  if (c.endDate) return c.endDate;
  const last = c.fees.filter((f) => f.amount > 0).at(-1);
  if (!last) return null;
  const d = asDate(`${last.month}-01`);
  d.setUTCMonth(d.getUTCMonth() + 1);
  return d.toISOString().slice(0, 10);
}

/** Whole months from the start of the contract to today, or to its end. */
export function monthsWithUs(c: Customer): number | null {
  const end = c.status === "ended" ? endOf(c) : TODAY;
  if (!end) return null;
  const [y1, m1, d1] = c.startDate.split("-").map(Number);
  const [y2, m2, d2] = end.split("-").map(Number);
  return Math.max(0, (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0));
}

export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
export const newId = () => crypto.randomUUID?.() ?? `id-${Date.now()}-${Math.random()}`;
