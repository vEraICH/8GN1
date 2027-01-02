import { useRef, useState, type ReactNode } from "react";
import { ME, PEOPLE, SETTINGS, TASKS, TODAY, type Task } from "./model";
import { NEW_VIEW, StoreContext, type Store } from "./store";

/** Everything lives in memory while the app is open. Nothing is sent anywhere. */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [tasks, setTasks] = useState<Task[]>(TASKS);
  const [people, setPeople] = useState(PEOPLE);
  const [settings, setSettings] = useState(SETTINGS);
  const [view, setView] = useState(NEW_VIEW);
  const nextId = useRef(1);

  const change = (id: string, edit: (task: Task) => Task) =>
    setTasks((all) => all.map((task) => (task.id === id ? edit(task) : task)));

  const store: Store = {
    tasks,
    people,
    settings,
    view,
    setView: (part) => setView((now) => ({ ...now, ...part })),
    setSettings: (part) => setSettings((now) => ({ ...now, ...part })),
    updatePerson: (id, part) => setPeople((all) => all.map((p) => (p.id === id ? { ...p, ...part } : p))),
    updateTask: (id, part) => change(id, (task) => ({ ...task, ...part })),
    addTask: (draft) => {
      const id = `new${nextId.current++}`;
      setTasks((all) => [...all, { ...draft, id, stage: "todo", description: "", comments: [] }]);
      return id;
    },
    deleteTask: (id) => setTasks((all) => all.filter((task) => task.id !== id)),
    addComment: (taskId, text) => {
      const comment = { id: `newc${nextId.current++}`, authorId: ME, at: TODAY, text };
      change(taskId, (task) => ({ ...task, comments: [...task.comments, comment] }));
    },
  };

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}
