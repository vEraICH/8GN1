import { Button } from "../button/button";
import { Field, Input } from "../input/input";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "./dialog";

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
      <Field htmlFor="sample-project-name" label="Name" hint="Up to 60 characters.">
        <Input id="sample-project-name" defaultValue="Harbour redesign" />
      </Field>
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
