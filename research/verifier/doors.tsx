// Doors: a rule broken on purpose, let through with a reason. The marks at the end of a line say what must still be reported.
// The door is a comment on the line above. A door that is wrong, or that nobody needs, is itself a report.

import { Avatar, Button } from "@8gn1/ui";
// verify-disable-next-line one-main-action -- both answers weigh the same here
export const Open = () => <p><Button>Yes</Button><Button>No</Button></p>;
export const Inside = () => (
  <div className="flex gap-2">
    <Button>Yes</Button>
    {/* verify-disable-next-line one-main-action, same-height -- the big one is the point of this page */}
    <Button size="lg">No</Button>
  </div>
);
// verify-disable-next-line one-main-action FAULT door
export const NoReason = () => <p><Button>Yes</Button><Button>No</Button></p>; // FAULT one-main-action
// verify-disable-next-line two-main-actions -- a name that does not exist. FAULT door
export const NoSuchRule = () => <p><Button>Yes</Button><Button>No</Button></p>; // FAULT one-main-action
// verify-disable-next-line read-once -- nothing here breaks it. FAULT door
export const NotNeeded = () => <p>Nobody</p>;
// verify-disable-next-line one-main-action -- the door is for another rule. FAULT door
export const OtherRule = () => <Avatar fallback="RS" />; // FAULT read-once
// In a text it is only a text.
export const Text = () => <p>{"// verify-disable-next-line nothing"}</p>;
