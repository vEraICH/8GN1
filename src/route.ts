import { useEffect, useState } from "react";

export type Page = "my-work" | "tasks" | "projects" | "settings";

export interface Route {
  page: Page;
  projectId: string | null;
  taskId: string | null;
  /** The address of the list, without a task. */
  place: string;
}

// #/tasks, #/projects/east, and after any of them /task/t01.
function parse(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  const at = parts.indexOf("task");
  const taskId = at >= 0 ? (parts[at + 1] ?? null) : null;
  const [first, second] = at >= 0 ? parts.slice(0, at) : parts;
  const page: Page = first === "tasks" || first === "projects" || first === "settings" ? first : "my-work";
  const projectId = page === "projects" ? (second ?? null) : null;
  return { page, projectId, taskId, place: `#/${page}${projectId ? `/${projectId}` : ""}` };
}

export const taskHref = (place: string, id: string) => `${place}/task/${id}`;

/** Where each list was scrolled to on a phone, where the task covers it. */
export const listScroll = new Map<string, number>();

export function useRoute() {
  const [route, setRoute] = useState(() => parse(location.hash));
  useEffect(() => {
    let last = parse(location.hash);
    const onChange = () => {
      // The page still shows the old address here, so its scroll can be read.
      if (!last.taskId) listScroll.set(last.place, window.scrollY);
      last = parse(location.hash);
      setRoute(last);
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}
