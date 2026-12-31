import { Button, Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, DialogClose, Field, Input, Popover, PopoverContent, PopoverTrigger } from "@8gn1/ui";

export default function App() {
  return (
    <div className="p-4">
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="secondary">Rename the berth</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename the berth</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <Field label="Name" htmlFor="name">
              <Input id="name" defaultValue="North quay" />
            </Field>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="secondary">Naming rules</Button>
              </PopoverTrigger>
              <PopoverContent aria-label="Naming rules" className="w-64 p-3">
                <p className="text-body">A name is one or two words. It is painted on the quay.</p>
              </PopoverContent>
            </Popover>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button>Save</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
