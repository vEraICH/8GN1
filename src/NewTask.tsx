import { useState, type FormEvent } from "react";
import {
  Button,
  ConfirmDialog,
  DateField,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  Input,
  keepOpenWhileEditing,
  PeopleGroup,
  PeoplePicker,
  Select,
  useToast,
} from "@8gn1/ui";
import { formatDay, PRIORITIES, PROJECTS, type Priority } from "./model";
import { taskHref } from "./route";
import { useStore } from "./store";

const EMPTY = { title: "", projectId: PROJECTS[0].id, ownerId: null as string | null, due: "", priority: "none" as Priority };

export function NewTask({ open, onClose, place }: { open: boolean; onClose: () => void; place: string }) {
  const { add, me, people } = useStore();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [missing, setMissing] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const set = (change: Partial<typeof EMPTY>) => setForm((now) => ({ ...now, ...change }));

  const close = () => {
    setForm(EMPTY);
    setMissing(false);
    setDiscarding(false);
    onClose();
  };
  // Ask before typed work is lost.
  const ask = () => (JSON.stringify(form) === JSON.stringify(EMPTY) ? close() : setDiscarding(true));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const title = form.title.trim();
    if (!title) {
      setMissing(true);
      document.getElementById("new-title")?.focus();
      return;
    }
    const id = add({ ...form, title, due: form.due || null });
    toast({ title: "Task added", description: title, variant: "ok", action: { label: "Open", onClick: () => (location.hash = taskHref(place, id)) } });
    close();
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => !next && ask()}>
        <DialogContent aria-describedby={undefined} onEscapeKeyDown={keepOpenWhileEditing}>
          <form onSubmit={submit} noValidate>
            <DialogHeader>
              <DialogTitle>New task</DialogTitle>
            </DialogHeader>
            <DialogBody>
              <Field label="Title" htmlFor="new-title" error={missing ? "Enter a title for the task." : undefined}>
                <Input
                  id="new-title"
                  value={form.title}
                  required
                  aria-invalid={missing}
                  onChange={(e) => {
                    set({ title: e.target.value });
                    setMissing(false);
                  }}
                />
              </Field>
              <Field label="Project" htmlFor="new-project">
                <Select id="new-project" value={form.projectId} onChange={(e) => set({ projectId: e.target.value })}>
                  {PROJECTS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Owner" htmlFor="new-owner">
                <PeoplePicker id="new-owner" value={form.ownerId} onValueChange={(ownerId) => set({ ownerId })} me={me} nobodyLabel="Nobody">
                  <PeopleGroup label="Team" people={people.filter((p) => p.id !== me.id)} />
                </PeoplePicker>
              </Field>
              <Field label="Due date" htmlFor="new-due">
                <DateField id="new-due" label="Due date" value={form.due} onValueChange={(due) => set({ due })} format={formatDay} />
              </Field>
              <Field label="Priority" htmlFor="new-priority">
                <Select id="new-priority" value={form.priority} onChange={(e) => set({ priority: e.target.value as Priority })}>
                  {PRIORITIES.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={ask}>
                Cancel
              </Button>
              <Button type="submit">Add task</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={discarding}
        onOpenChange={setDiscarding}
        title="Discard this new task?"
        description="What you have entered will be lost."
        confirmLabel="Discard task"
        cancelLabel="Keep editing"
        onConfirm={close}
      />
    </>
  );
}
