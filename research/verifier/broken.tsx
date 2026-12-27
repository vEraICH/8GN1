// Breaks the first three rules on purpose, in shapes of growing difficulty. Do not copy from this file.
// Each fault is marked FAULT, on the line the report should point at. Everything under "Right" must stay silent.
import * as React from "react";
import { Button, Card, CardContent, ConfirmDialog, Dialog, DialogContent, DialogFooter, DialogTitle, DialogTrigger, Field, Input, PopoverClose, Select, Tabs, TabsContent } from "@8gn1/ui";

const products = ["Kettle", "Teapot", "Cup"];

// ---- Rule 7: controls placed together are the same height.

export const TwoSizesInARow = () => (
  <div className="flex gap-2">
    <Button size="sm" variant="ghost">Back</Button>
    <Button size="lg">Next</Button> {/* FAULT same-height */}
  </div>
);

/** The field is inside a wrapper, and the button inside a part that draws nothing. */
export const FieldBesideButton = () => (
  <div className="flex items-end gap-2">
    <Field htmlFor="find" label="Find">
      <Input id="find" />
    </Field>
    <PopoverClose asChild>
      <Button>Search</Button> {/* FAULT same-height */}
    </PopoverClose>
  </div>
);

/** The size is written in one component and the row in another. */
function Quiet({ size = "sm", children }: { size?: "sm" | "md"; children: React.ReactNode }) {
  return <Button variant="ghost" size={size}>{children}</Button>; // FAULT same-height
}
export const SizeFromAnotherComponent = () => (
  <DialogFooter>
    <Button variant="secondary">Keep</Button>
    <Quiet>Discard</Quiet>
  </DialogFooter>
);

// ---- button.md rule 1: at most one main action in a view.

/** Neither says `primary`: it is the default. */
export const TwoMainActions = () => (
  <main>
    <h1>Orders</h1>
    <Button>New order</Button>
    <Card>
      <CardContent className="pt-3.5">
        <Button>Export</Button> {/* FAULT one-main-action FAULT actions-in-footer */}
      </CardContent>
    </Card>
  </main>
);

/** One in the code, three on the screen. */
export const OnePerItem = () => (
  <ul>
    {products.map((name) => (
      <li key={name}>
        {name} <Button>Buy</Button> {/* FAULT one-main-action */}
      </li>
    ))}
  </ul>
);

export function OnePerUnknownItem({ orders }: { orders: { id: string }[] }) {
  return (
    <ul>
      {orders.map((order) => (
        <li key={order.id}>
          <Button>Open</Button> {/* FAULT one-main-action */}
        </li>
      ))}
    </ul>
  );
}

// ---- input.md rules 1 and 2: every control has a name.

export const OnlyAPlaceholder = () => <Input placeholder="Email" />; // FAULT control-has-name

export const IdsThatDoNotMatch = () => (
  <Field htmlFor="phone" label="Phone"> {/* FAULT control-has-name */}
    <Input id="telephone" />
  </Field>
);

export const NameThatPointsAtNothing = () => (
  <div>
    <span id="town">Town</span>
    <Select aria-labelledby="city" /> {/* FAULT control-has-name */}
  </div>
);

// ---- Right: each of these must stay silent.

export const OneOrTheOther = ({ editing }: { editing: boolean }) => (editing ? <Button>Save</Button> : <Button>Edit</Button>);

export const AMainActionForThePageAndOneForTheDialog = () => (
  <main>
    <Dialog>
      <DialogTrigger asChild>
        <Button>New project</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>New project</DialogTitle>
        <DialogFooter>
          <Button variant="ghost">Cancel</Button>
          <Button>Create project</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <ConfirmDialog open={false} onOpenChange={() => {}} onConfirm={() => {}} title="Leave this page?" description="Your text is lost." confirmLabel="Leave" />
  </main>
);

export const OnePanelAtATime = () => (
  <Tabs defaultValue="a">
    <TabsContent value="a"><Button>Save name</Button></TabsContent>
    <TabsContent value="b"><Button>Save address</Button></TabsContent>
  </Tabs>
);

/** Different sizes, but one under the other. */
export const DifferentLines = () => (
  <div className="flex flex-col gap-2">
    <Button size="lg">Continue</Button>
    <Button size="sm" variant="ghost">Skip</Button>
  </div>
);

export function NameFromAnIdMadeWhenItRuns() {
  const id = React.useId();
  return (
    <div>
      <label htmlFor={`${id}-town`}>Town</label>
      <Input id={`${id}-town`} />
      <label>
        Country <Input />
      </label>
    </div>
  );
}
