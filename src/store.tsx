import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { ME, PEOPLE, SETTINGS, TASKS, TODAY, type Person, type Task } from "./model";

export type Column = "owner" | "due" | "priority" | "stage" | "project";

export interface TaskView {
  search: string;
  stage: string;
  owner: string;
  priority: string;
  columns: Record<Column, boolean>;
  grouped: boolean;
}

export type NewTask = Pick<Task, "title" | "projectId" | "ownerId" | "due" | "priority">;

function useAppState() {
  const [tasks, setTasks] = useState<Task[]>(TASKS);
  const [people, setPeople] = useState<Person[]>(PEOPLE);
  const [settings, setSettings] = useState(SETTINGS);
  const [view, setView] = useState<TaskView>({
    search: "",
    stage: "all",
    owner: "all",
    priority: "all",
    columns: { owner: true, due: true, priority: true, stage: true, project: true },
    grouped: false,
  });
  const nextId = useRef(1);
  /** Comments typed and not yet added, so leaving a task does not lose them. */
  const drafts = useRef(new Map<string, string>());

  const actions = useMemo(
    () => ({
      update: (id: string, patch: Partial<Task>) =>
        setTasks((all) => all.map((t) => (t.id === id ? { ...t, ...patch } : t))),
      add(input: NewTask): string {
        const id = `new-${nextId.current++}`;
        setTasks((all) => [...all, { ...input, id, stage: "todo", description: "", comments: [] }]);
        return id;
      },
      remove: (id: string) => setTasks((all) => all.filter((t) => t.id !== id)),
      comment(id: string, text: string) {
        const comment = { id: `new-comment-${nextId.current++}`, authorId: ME, at: TODAY, text };
        setTasks((all) => all.map((t) => (t.id === id ? { ...t, comments: [...t.comments, comment] } : t)));
      },
      saveProfile: (name: string, email: string) =>
        setPeople((all) => all.map((p) => (p.id === ME ? { ...p, name, email } : p))),
    }),
    [],
  );

  const me = people.find((p) => p.id === ME)!;
  const personName = (id: string | null) => people.find((p) => p.id === id)?.name ?? "Nobody";

  return { tasks, people, me, personName, settings, setSettings, view, setView, drafts, ...actions };
}

const AppContext = createContext<ReturnType<typeof useAppState> | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  return <AppContext.Provider value={useAppState()}>{children}</AppContext.Provider>;
}

export function useApp() {
  const state = useContext(AppContext);
  if (!state) throw new Error("useApp needs an AppProvider above it");
  return state;
}
