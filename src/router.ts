import { useSyncExternalStore } from "react";

export interface Route {
  page: "my-work" | "tasks" | "projects" | "project" | "settings" | "unknown";
  projectId: string;
  /** The task open beside the page, if any. */
  taskId: string | null;
  /** The page's own address, without the open task. */
  base: string;
}

function parse(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  let taskId: string | null = null;
  if (parts.length >= 2 && parts[parts.length - 2] === "task") {
    taskId = parts[parts.length - 1];
    parts.splice(-2);
  }
  const [first = "my-work", second, third] = parts;
  let page: Route["page"] = "unknown";
  if (!third) {
    if (first === "projects") page = second ? "project" : "projects";
    else if (!second && (first === "my-work" || first === "tasks" || first === "settings")) page = first;
  }
  return { page, projectId: second ?? "", taskId, base: `#/${[first, second].filter(Boolean).join("/")}` };
}

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export function useRoute(): Route {
  return parse(useSyncExternalStore(subscribe, () => window.location.hash));
}

export const taskHref = (base: string, taskId: string) => `${base}/task/${taskId}`;
