import data from "./data.json";

export type Priority = "urgent" | "high" | "medium" | "low" | "none";
export type Stage = "todo" | "doing" | "done";

export interface Comment {
  id: string;
  authorId: string;
  /** "YYYY-MM-DDTHH:MM" from the data; only the day for one written in the app. */
  at: string;
  text: string;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  ownerId: string | null;
  due: string | null;
  priority: Priority;
  stage: Stage;
  description: string;
  comments: Comment[];
}

export interface Person {
  id: string;
  name: string;
  email: string;
}

export const TODAY = data.today;
export const ME = data.signedInId;
export const PROJECTS = data.projects;
export const PEOPLE: Person[] = data.people;
export const TASKS = data.tasks as Task[];
export const SETTINGS = data.settings;

export const PRIORITIES: { value: Priority; label: string }[] = [
  { value: "urgent", label: "Urgent" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
  { value: "none", label: "None" },
];

export const STAGES: { value: Stage; label: string }[] = [
  { value: "todo", label: "To do" },
  { value: "doing", label: "In progress" },
  { value: "done", label: "Done" },
];

export const priorityLabel = (value: Priority) => PRIORITIES.find((p) => p.value === value)!.label;
export const stageLabel = (value: Stage) => STAGES.find((s) => s.value === value)!.label;
export const projectName = (id: string) => PROJECTS.find((p) => p.id === id)?.name ?? "";

const asDate = (iso: string) => new Date(`${iso}T00:00:00Z`);

export function formatDay(iso: string) {
  const date = asDate(iso);
  const parts = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  const year = iso.slice(0, 4) === TODAY.slice(0, 4) ? "" : ` ${part("year")}`;
  return `${part("weekday")} ${part("day")} ${part("month")}${year}`;
}

export function formatWhen(at: string) {
  const [day, time] = at.split("T");
  const words = day === TODAY ? "Today" : formatDay(day);
  return time ? `${words}, ${time}` : words;
}

/** The Sunday that ends the week of TODAY. */
const weekEnd = (() => {
  const date = asDate(TODAY);
  date.setUTCDate(date.getUTCDate() + ((7 - date.getUTCDay()) % 7));
  return date.toISOString().slice(0, 10);
})();

export const isLate = (task: Task) => task.stage !== "done" && task.due !== null && task.due < TODAY;
export const isThisWeek = (task: Task) => task.due !== null && task.due >= TODAY && task.due <= weekEnd;

const rank = (p: Priority) => PRIORITIES.findIndex((x) => x.value === p);

/** Soonest first, undated last; the more urgent first on one day. */
export const byDue = (a: Task, b: Task) =>
  (a.due ?? "9999").localeCompare(b.due ?? "9999") || rank(a.priority) - rank(b.priority);
