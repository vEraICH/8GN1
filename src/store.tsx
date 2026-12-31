import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { ME, PEOPLE, SETTINGS, TASKS, TODAY, type Person, type Task } from "./model";

export interface ListView {
  search: string;
  stage: string;
  owner: string;
  priority: string;
  columns: { owner: boolean; due: boolean; priority: boolean; stage: boolean; project: boolean };
  grouped: boolean;
}

const START_VIEW: ListView = {
  search: "",
  stage: "all",
  owner: "all",
  priority: "all",
  columns: { owner: true, due: true, priority: true, stage: true, project: true },
  grouped: false,
};

function useStoreValue() {
  const [tasks, setTasks] = useState<Task[]>(TASKS);
  const [people, setPeople] = useState<Person[]>(PEOPLE);
  const [settings, setSettings] = useState(SETTINGS);
  const [view, setView] = useState<ListView>(START_VIEW);
  // Comments typed and not yet added, kept while a person looks elsewhere.
  const drafts = useRef(new Map<string, string>());
  const nextId = useRef(1);

  return useMemo(() => {
    const update = (id: string, change: Partial<Task>) =>
      setTasks((now) => now.map((t) => (t.id === id ? { ...t, ...change } : t)));
    return {
      tasks,
      people,
      settings,
      view,
      drafts: drafts.current,
      me: people.find((p) => p.id === ME)!,
      personName: (id: string | null) => people.find((p) => p.id === id)?.name ?? "Nobody",
      setSettings,
      setView,
      update,
      add(task: Pick<Task, "title" | "projectId" | "ownerId" | "due" | "priority">) {
        const id = `new${nextId.current++}`;
        setTasks((now) => [...now, { ...task, id, stage: "todo", description: "", comments: [] }]);
        return id;
      },
      remove: (id: string) => setTasks((now) => now.filter((t) => t.id !== id)),
      comment(taskId: string, text: string) {
        const id = `newm${nextId.current++}`;
        setTasks((now) =>
          now.map((t) => (t.id === taskId ? { ...t, comments: [...t.comments, { id, authorId: ME, at: TODAY, text }] } : t)),
        );
      },
      saveMe: (name: string, email: string) =>
        setPeople((now) => now.map((p) => (p.id === ME ? { ...p, name, email } : p))),
    };
  }, [tasks, people, settings, view]);
}

const Store = createContext<ReturnType<typeof useStoreValue> | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  return <Store.Provider value={useStoreValue()}>{children}</Store.Provider>;
}

export const useStore = () => useContext(Store)!;
