import * as React from "react";
import { SettingsSwitch } from "./settings-switch";


function Row(props: Omit<React.ComponentProps<typeof SettingsSwitch>, "checked" | "onChange"> & { start?: boolean }) {
  const { start = false, ...rest } = props;
  const [on, setOn] = React.useState(start);
  return <SettingsSwitch {...rest} checked={on} onChange={setOn} />;
}

/** A title and a switch. Pressing anywhere on the row flips it. */
export const basic = () => (
  <div className="max-w-xs rounded-lg border border-border bg-surface p-1">
    <Row title="Show finished tasks" start />
    <Row title="Show archived projects" />
  </div>
);

/** With a second line that says what the setting does. */
export const withDetail = () => (
  <div className="max-w-xs rounded-lg border border-border bg-surface p-1">
    <Row title="Advanced mode" detail="Show estimates, dates and dependencies" start />
  </div>
);

/** `sub` indents a row that belongs to the one above it. */
export const sub = () => (
  <div className="max-w-xs rounded-lg border border-border bg-surface p-1">
    <Row title="Show finished tasks" start />
    <Row sub title="Only from this week" />
  </div>
);
