import data from "./data.json";

export type Priority = "urgent" | "high" | "medium" | "low" | "none";
export type Stage = "todo" | "doing" | "done";

export interface Comment {
  id: string;
  authorId: string;
  /** "YYYY-MM-DD" or "YYYY-MM-DDTHH:MM". */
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

export const TODAY: string = data.today;
export const ME: string = data.signedInId;
export const PROJECTS = data.projects;
export const PEOPLE: Person[] = data.people;
export const SETTINGS = data.settings;
export const TASKS = data.tasks as Task[];

export const PRIORITIES: Priority[] = ["urgent", "high", "medium", "low", "none"];
export const PRIORITY_NAME: Record<Priority, string> = {
  urgent: "Urgent",
  high: "High",
  medium: "Medium",
  low: "Low",
  none: "None",
};
export const STAGES: Stage[] = ["todo", "doing", "done"];
export const STAGE_NAME: Record<Stage, string> = { todo: "To do", doing: "In progress", done: "Done" };

export const projectName = (id: string) => PROJECTS.find((p) => p.id === id)?.name ?? "Unknown project";

const asDate = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`);

/** The one way this app writes a day: "Fri 15 Jan", with the year when it is not this one. */
export function formatDay(iso: string): string {
  const date = asDate(iso);
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(date);
  const year = iso.slice(0, 4) === TODAY.slice(0, 4) ? "" : ` ${iso.slice(0, 4)}`;
  return `${part({ weekday: "short" })} ${part({ day: "numeric" })} ${part({ month: "short" })}${year}`;
}

export const formatMoment = (at: string) => (at.length > 10 ? `${formatDay(at)}, ${at.slice(11, 16)}` : formatDay(at));

/** The Sunday that ends the week today is in. */
export const WEEK_END: string = (() => {
  const date = asDate(TODAY);
  date.setUTCDate(date.getUTCDate() + (6 - ((date.getUTCDay() + 6) % 7)));
  return date.toISOString().slice(0, 10);
})();

export const isLate = (task: Task) => task.stage !== "done" && task.due !== null && task.due < TODAY;

/** Soonest due first, no date last; the more urgent first on the same day. */
export const byDue = (a: Task, b: Task) =>
  (a.due ?? "9999").localeCompare(b.due ?? "9999") || PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority);
