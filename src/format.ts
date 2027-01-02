import type { Billing, Customer, Status } from "./store";
import { today } from "./store";

const euro = new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const euroCents = new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR" });
export const money = (value: number) => (Number.isInteger(value) ? euro : euroCents).format(value);

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const date = (iso: string) => day.format(new Date(`${iso}T00:00:00Z`));

const shortMonth = new Intl.DateTimeFormat("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" });
export const month = (iso: string) => shortMonth.format(new Date(`${iso}-01T00:00:00Z`));

export const statusName: Record<Status, string> = { active: "Active", "on-hold": "On hold", ended: "Ended" };
export const statusTone = { active: "success", "on-hold": "warning", ended: "neutral" } as const;
export const statusDot: Record<Status, string> = {
  active: "bg-success",
  "on-hold": "bg-warning",
  ended: "bg-neutral",
};
export const billingName: Record<Billing, string> = {
  monthly: "Every month",
  quarterly: "Every quarter",
  yearly: "Every year",
};

/** The day the contract ended. The data gives none, so for old ones it is the end of the last month that was paid. */
function endOf(customer: Customer) {
  if (customer.status !== "ended") return today;
  if (customer.endedOn) return customer.endedOn;
  const last = customer.fees.map((fee) => (fee.amount ?? 0) > 0).lastIndexOf(true);
  const after = customer.fees[last + 1];
  return last >= 0 && after ? `${after.month}-01` : today;
}

/** Whole months from the start of the contract to today, or to its end. */
export function monthsWithUs(customer: Customer) {
  const [y1, m1, d1] = customer.startDate.split("-").map(Number);
  const [y2, m2, d2] = endOf(customer).split("-").map(Number);
  return Math.max(0, (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0));
}

export const looksLikeEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim());
