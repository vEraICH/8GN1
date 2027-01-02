import { useSyncExternalStore } from "react";
import { PROJECTS } from "./model";

export type Place = "my-work" | "tasks" | "projects" | "settings";

export interface Route {
  place: Place;
  projectId: string | null;
  taskId: string | null;
  /** The address of the place without an open task, such as "#/projects/east". */
  base: string;
}

// #/my-work, #/my-work/t01, #/tasks, #/tasks/t01, #/projects, #/projects/east, #/projects/east/t01, #/settings
function parse(hash: string): Route {
  const [first, second, third] = hash.replace(/^#\/?/, "").split("/");
  if (first === "tasks") return { place: "tasks", projectId: null, taskId: second || null, base: "#/tasks" };
  if (first === "settings") return { place: "settings", projectId: null, taskId: null, base: "#/settings" };
  if (first === "projects") {
    const project = PROJECTS.find((p) => p.id === second);
    return project
      ? { place: "projects", projectId: project.id, taskId: third || null, base: `#/projects/${project.id}` }
      : { place: "projects", projectId: null, taskId: null, base: "#/projects" };
  }
  return { place: "my-work", projectId: null, taskId: (first === "my-work" && second) || null, base: "#/my-work" };
}

const subscribe = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};

export function useRoute(): Route {
  return parse(useSyncExternalStore(subscribe, () => window.location.hash));
}
