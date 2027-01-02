import type { ReactNode } from "react";
import { TaskPanel } from "./TaskPanel";

/**
 * A list with one task beside it. From 1024 pixels the two stand side by side and scroll
 * on their own. Below that the task takes the screen; the list stays mounted, unseen.
 */
export function Split({ taskId, base, children }: { taskId: string | null; base: string; children: ReactNode }) {
  // The same elements with and without a task, so that the list is never mounted anew.
  return (
    <div className={taskId ? "lg:grid lg:h-full lg:grid-cols-2 lg:grid-rows-1 lg:gap-4" : undefined}>
      <div className={taskId ? "hidden min-w-0 lg:block lg:min-h-0 lg:overflow-y-auto" : undefined}>{children}</div>
      {taskId && <TaskPanel taskId={taskId} base={base} />}
    </div>
  );
}
