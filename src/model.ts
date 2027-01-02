import data from "./data.json";

export type Priority = "urgent" | "high" | "medium" | "low" | "none";
export type Stage = "todo" | "doing" | "done";

export interface Person {
  id: string;
  name: string;
  email: string;
}

export interface Comment {
  id: string;
  authorId: string;
  /** "YYYY-MM-DDTHH:MM", or "YYYY-MM-DD" for one written in the app. */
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

export interface Settings {
  emailWhenAssigned: boolean;
  mondaySummary: boolean;
  showDoneInLists: boolean;
}

export const TODAY: string = data.today;
export const ME: string = data.signedInId;
export const PROJECTS = data.projects;
export const PEOPLE = data.people as Person[];
export const TASKS = data.tasks as Task[];
export const SETTINGS: Settings = data.settings;

export const PRIORITIES: { value: Priority; label: string; dot: string }[] = [
  { value: "urgent", label: "Urgent", dot: "bg-danger" },
  { value: "high", label: "High", dot: "bg-warning" },
  { value: "medium", label: "Medium", dot: "bg-neutral" },
  { value: "low", label: "Low", dot: "bg-neutral" },
  { value: "none", label: "None", dot: "bg-neutral" },
];

export const STAGES: { value: Stage; label: string; dot: string }[] = [
  { value: "todo", label: "To do", dot: "bg-neutral" },
  { value: "doing", label: "In progress", dot: "bg-accent" },
  { value: "done", label: "Done", dot: "bg-success" },
];

export const projectName = (id: string) => PROJECTS.find((p) => p.id === id)?.name ?? "";

// A day has no time zone, so all date arithmetic is done in UTC.
const toDate = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`);

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** The app's one way to write a day. */
export function formatDay(iso: string): string {
  const date = toDate(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const text = dayFormat.format(date).replace(",", "");
  return iso.slice(0, 4) === TODAY.slice(0, 4) ? text : `${text} ${iso.slice(0, 4)}`;
}

export function formatWhen(at: string): string {
  const day = at.slice(0, 10) === TODAY ? "Today" : formatDay(at.slice(0, 10));
  const time = at.slice(11, 16);
  return time ? `${day}, ${time}` : day;
}

/** The Sunday that ends the week "today" is in. */
export const END_OF_WEEK = (() => {
  const date = toDate(TODAY);
  date.setUTCDate(date.getUTCDate() + ((7 - date.getUTCDay()) % 7));
  return date.toISOString().slice(0, 10);
})();

export const isLate = (task: Task) => task.stage !== "done" && task.due !== null && task.due < TODAY;

const rank = (p: Priority) => PRIORITIES.findIndex((x) => x.value === p);

/** What needs doing first: open before done, then by due date (none last), then by priority. */
export function byUrgency(a: Task, b: Task): number {
  return (
    Number(a.stage === "done") - Number(b.stage === "done") ||
    (a.due ?? "9999").localeCompare(b.due ?? "9999") ||
    rank(a.priority) - rank(b.priority)
  );
}
