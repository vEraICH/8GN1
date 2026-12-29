// The page for `run.mjs --toast` (`?show=toast&asked`): an app with toasts, two dialogs and a field. The questions press it
// from outside, and are in toast-questions.mjs. What a person can try on a phone is in toast.tsx.
import * as React from "react";
import { Button } from "../../packages/ui/src/components/button/button";
import { Dialog, DialogContent, DialogTitle } from "../../packages/ui/src/components/dialog/dialog";
import { Input } from "../../packages/ui/src/components/input/input";
import { ToasterProvider, useToast } from "../../packages/ui/src/components/toaster/toaster";

const counted = { undone: 0 };
const undo = { label: "Undo", onClick: () => void counted.undone++ };
const TOASTS: Record<string, Parameters<ReturnType<typeof useToast>>[0]> = {
  export: { title: "Harbour list exported", description: "The file is in your downloads. It holds every boat of this week, with its berth and its length." },
  fail: { title: "Could not save the tide table", variant: "danger" },
  boat: { title: "Boat moved to berth 14", variant: "ok", action: undo },
  free: { title: "Berth 7 is free again" },
  long: { title: "The boat Northern Light moved from berth 3 to berth 14", variant: "ok", action: undo },
};

function App() {
  const toast = useToast();
  const [open, setOpen] = React.useState({ first: false, second: false });
  const set = (which: "first" | "second", is: boolean) => setOpen((all) => ({ ...all, [which]: is }));
  React.useEffect(() => {
    Object.assign(window, { counted, fire: (...names: string[]) => names.forEach((name) => toast(TOASTS[name]!)), set, slowly: (which: "first") => React.startTransition(() => set(which, true)) });
  });
  return (
    <main className="grid justify-items-start gap-3 p-5">
      <h1 className="text-title role-strong">Harbour</h1>
      <Input data-b="Field" defaultValue="a field" />
      <Dialog open={open.first} onOpenChange={(is) => set("first", is)}>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>Berth 14</DialogTitle>
          <Input data-b="First" />
          <Button data-b="Move" onClick={() => toast(TOASTS.boat!)}>Move</Button>
          <Button data-b="Save" onClick={() => { toast(TOASTS.boat!); set("first", false); }}>Save</Button>
          <Dialog open={open.second} onOpenChange={(is) => set("second", is)}>
            <DialogContent aria-describedby={undefined} data-second="">
              <DialogTitle>Sure?</DialogTitle>
              <Button data-b="Yes">Yes</Button>
            </DialogContent>
          </Dialog>
        </DialogContent>
      </Dialog>
      <div style={{ height: 2000 }} />
    </main>
  );
}
export const Asked = () => <ToasterProvider><App /></ToasterProvider>;
