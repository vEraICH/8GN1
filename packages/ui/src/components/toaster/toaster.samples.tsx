import { Button } from "../button/button";
import { ToasterProvider, useToast } from "./toaster";

type Input = Parameters<ReturnType<typeof useToast>>[0];

function Fire({ label, toasts }: { label: string; toasts: Input[] }) {
  const toast = useToast();
  return (
    <Button variant="secondary" data-sample-trigger="click" onClick={() => toasts.forEach(toast)}>
      {label}
    </Button>
  );
}

/** In an app `ToasterProvider` is mounted once, near the top. Here each sample has its own so it stands alone. */
const sample = (label: string, ...toasts: Input[]) => (
  <ToasterProvider>
    <Fire label={label} toasts={toasts} />
  </ToasterProvider>
);

/** The plain call: a title. Press the button; the toast appears at the bottom right and leaves after four seconds. */
export const basic = () => sample("Copy link", { title: "Link copied" });

/** Something worked. */
export const ok = () => sample("Create project", { title: "Project created", variant: "ok" });

/** Something the person should know about. */
export const warn = () => sample("Go offline", { title: "You are offline", description: "Changes are saved when you are back.", variant: "warn" });

/** Something failed, with a second line saying what to do. */
export const danger = () =>
  sample("Save", { title: "Could not save", description: "The server did not answer. Try again in a moment.", variant: "danger" });

/** With an action. A toast with an action stays ten seconds, so there is time to reach it. */
export const withAction = () =>
  sample("Archive task", { title: "Task archived", variant: "ok", action: { label: "Undo", onClick: () => {} } });

const exported: Input = { title: "Harbour list exported", description: "The file is in your downloads. It holds every boat of this week, with its berth and its length." };
const free: Input = { title: "Berth 7 is free again" };
const moved: Input = { title: "Boat moved to berth 14", variant: "ok", action: { label: "Undo", onClick: () => {} } };

/** Several at once: the newest is whole, the others show an edge. Point at the pile or tap it, and it opens into a list. */
export const several = () => sample("Finish three things", exported, free, moved);

/** A failure is never hidden: it stands whole above the pile, also when newer toasts come. */
export const failureStays = () => sample("Fail one of four", { title: "Could not save the tide table", description: "Try again in a moment.", variant: "danger" }, exported, free, moved);
