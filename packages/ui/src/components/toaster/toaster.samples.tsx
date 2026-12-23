import { Button } from "../button/button";
import { ToasterProvider, useToast } from "./toaster";

type Input = Parameters<ReturnType<typeof useToast>>[0];

function Fire({ label, toast: input }: { label: string; toast: Input }) {
  const toast = useToast();
  return (
    <Button variant="secondary" data-sample-trigger="click" onClick={() => toast(input)}>
      {label}
    </Button>
  );
}

/** In an app `ToasterProvider` is mounted once, near the top. Here each sample has its own so it stands alone. */
const sample = (label: string, toast: Input) => (
  <ToasterProvider>
    <Fire label={label} toast={toast} />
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
