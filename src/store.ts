import { createContext, useContext } from "react";
import type { Person, Priority, Settings, Stage, Task } from "./model";

export interface ListView {
  search: string;
  stage: Stage | "all";
  owner: string; // "all", "nobody" or a person's id
  priority: Priority | "all";
  columns: { owner: boolean; due: boolean; priority: boolean; stage: boolean; project: boolean };
  grouped: boolean;
}

export const NEW_VIEW: ListView = {
  search: "",
  stage: "all",
  owner: "all",
  priority: "all",
  columns: { owner: true, due: true, priority: true, stage: true, project: true },
  grouped: false,
};

export interface Store {
  tasks: Task[];
  people: Person[];
  settings: Settings;
  view: ListView;
  setView: (change: Partial<ListView>) => void;
  setSettings: (change: Partial<Settings>) => void;
  updatePerson: (id: string, change: Partial<Person>) => void;
  updateTask: (id: string, change: Partial<Task>) => void;
  addTask: (task: Omit<Task, "id" | "comments" | "stage" | "description">) => string;
  deleteTask: (id: string) => void;
  addComment: (taskId: string, text: string) => void;
}

export const StoreContext = createContext<Store | null>(null);

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("No store");
  return store;
}

export function useName() {
  const { people } = useStore();
  return (id: string | null) => people.find((p) => p.id === id)?.name ?? "Nobody";
}
