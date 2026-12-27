import * as React from "react";
import { Radio, RadioGroup } from "./radio-group";

/** One of three, one chosen at first. Press another, or use the arrow keys, to change. */
export const basic = () => (
  <RadioGroup label="How often" defaultValue="week">
    <Radio value="day" label="Every day" />
    <Radio value="week" label="Every week" />
    <Radio value="month" label="Every month" />
  </RadioGroup>
);

/** Each option with a line of help. */
export const withHints = () => (
  <RadioGroup label="Who can see it" defaultValue="team" className="max-w-xs">
    <Radio value="me" label="Only me" hint="Nobody else finds it, not even in search." />
    <Radio value="team" label="My team" hint="Everyone in the team can read and change it." />
    <Radio value="all" label="Everyone" hint="Anyone who is signed in can read it." />
  </RadioGroup>
);

function Asked() {
  const [picked, setPicked] = React.useState<string | null>(null);
  return (
    <RadioGroup label="Delivery" value={picked} onValueChange={setPicked} error={picked ? undefined : "Choose how to send it."}>
      <Radio value="post" label="By post" />
      <Radio value="hand" label="Collect by hand" />
    </RadioGroup>
  );
}

/** Nothing chosen yet, with what is wrong said under the options. Choose one and it goes. */
export const withError = () => <Asked />;

/** One option off, then a whole group off. */
export const disabled = () => (
  <div className="flex flex-col gap-4">
    <RadioGroup label="Plan" defaultValue="small">
      <Radio value="small" label="Small" />
      <Radio value="large" label="Large" hint="Not available on this account." disabled />
    </RadioGroup>
    <RadioGroup label="Billing" defaultValue="year" disabled>
      <Radio value="month" label="By the month" />
      <Radio value="year" label="By the year" />
    </RadioGroup>
  </div>
);
