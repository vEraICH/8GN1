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
  PeopleGroup,
  PeoplePicker,
  Select,
  keepOpenWhileEditing,
  useToast,
} from "@8gn1/ui";
import { ME, PRIORITIES, PROJECTS, formatDay, type Priority } from "../model";
import { useStore } from "../store";

const EMPTY = { title: "", projectId: PROJECTS[0].id, ownerId: null as string | null, due: "", priority: "none" as Priority };

export function AddTask({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { people, addTask } = useStore();
  const toast = useToast();
  const [draft, setDraft] = useState(EMPTY);
  const [tried, setTried] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const me = people.find((p) => p.id === ME)!;
  const missing = draft.title.trim() === "";
  const dirty = JSON.stringify(draft) !== JSON.stringify(EMPTY);

  const close = () => {
    setDraft(EMPTY);
    setTried(false);
    setDiscarding(false);
    onOpenChange(false);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (missing) {
      setTried(true);
      document.getElementById("new-title")?.focus();
      return;
    }
    const id = addTask({ ...draft, title: draft.title.trim(), due: draft.due || null });
    close();
    toast({
      title: "Task added",
      variant: "ok",
      action: { label: "Open", onClick: () => (window.location.hash = `#/tasks/${id}`) },
    });
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : dirty ? setDiscarding(true) : close())}>
        <DialogContent aria-describedby={undefined} onEscapeKeyDown={keepOpenWhileEditing}>
          <DialogHeader>
            <DialogTitle>New task</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} noValidate>
            <DialogBody>
              <Field label="Title" htmlFor="new-title" error={tried && missing ? "Enter a title for the task." : undefined}>
                <Input
                  id="new-title"
                  required
                  aria-invalid={tried && missing ? true : undefined}
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                />
              </Field>
              <Field label="Project" htmlFor="new-project">
                <Select
                  id="new-project"
                  value={draft.projectId}
                  onChange={(e) => setDraft({ ...draft, projectId: e.target.value })}
                >
                  {PROJECTS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Owner" htmlFor="new-owner">
                <PeoplePicker
                  id="new-owner"
                  me={me}
                  nobodyLabel="Nobody"
                  value={draft.ownerId}
                  onValueChange={(ownerId) => setDraft((now) => ({ ...now, ownerId }))}
                >
                  <PeopleGroup label="Our team" people={people} />
                </PeoplePicker>
              </Field>
              <Field label="Due date" htmlFor="new-due">
                <DateField
                  id="new-due"
                  label="Due date"
                  value={draft.due}
                  format={formatDay}
                  onValueChange={(due) => setDraft((now) => ({ ...now, due }))}
                />
              </Field>
              <Field label="Priority" htmlFor="new-priority">
                <Select
                  id="new-priority"
                  value={draft.priority}
                  onChange={(e) => setDraft({ ...draft, priority: e.target.value as Priority })}
                >
                  {PRIORITIES.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={close}>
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
        description="What you have typed will be lost."
        confirmLabel="Discard task"
        cancelLabel="Keep editing"
        onConfirm={close}
      />
    </>
  );
}
