import { Button } from "../button/button";
import { Field, Input } from "../input/input";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "./dialog";

/** A dialog with a title, a description and two actions. Press the button to open it. */
export const basic = () => (
  <Dialog>
    <DialogTrigger asChild>
      <Button variant="secondary" data-sample-trigger="click">
        Open dialog
      </Button>
    </DialogTrigger>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Archive this project?</DialogTitle>
        <DialogDescription>It moves out of your lists. You can restore it at any time.</DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <DialogClose asChild>
          <Button>Archive</Button>
        </DialogClose>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

/** A dialog holding a short form. */
export const withForm = () => (
  <Dialog>
    <DialogTrigger asChild>
      <Button data-sample-trigger="click">New project</Button>
    </DialogTrigger>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>New project</DialogTitle>
        <DialogDescription>Give it a name. You can change everything else later.</DialogDescription>
      </DialogHeader>
      <DialogBody>
        <Field htmlFor="sample-project-name" label="Name" hint="Up to 60 characters.">
          <Input id="sample-project-name" defaultValue="Harbour redesign" />
        </Field>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="ghost">Cancel</Button>
        </DialogClose>
        <DialogClose asChild>
          <Button>Create project</Button>
        </DialogClose>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

const rows = [
  ["Owner", "Robin Stone"],
  ["Status", "In progress"],
  ["Due", "12 March"],
  ["Estimate", "6 hours"],
];

/** The large size, for a whole record: a header, a part that scrolls and a footer. The close button is there by itself. */
export const record = () => (
  <Dialog>
    <DialogTrigger asChild>
      <Button variant="secondary" data-sample-trigger="click">
        Open record
      </Button>
    </DialogTrigger>
    <DialogContent size="lg">
      <DialogHeader>
        <DialogTitle>Redraw the harbour map from the survey of the new quay, with every berth, depth and light in its place, and keep the symbols that the pilots know</DialogTitle>
        <DialogDescription>Task 18 in Harbour redesign</DialogDescription>
      </DialogHeader>
      <DialogBody>
        <p>The current map predates the new quay. Redraw it from the survey, keeping the existing symbols.</p>
        <div>
          {rows.map(([label, value]) => (
            <Field key={label} label={label!} orientation="horizontal">
              {value}
            </Field>
          ))}
        </div>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button>Done</Button>
        </DialogClose>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);
