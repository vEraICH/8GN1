import * as React from "react";
import { Switch } from "./switch";

const row = { display: "flex", alignItems: "center", gap: 8 } as const;

/** A switch holds no state of its own, so each sample keeps it. */
function Live({ start, label, disabled }: { start: boolean; label: string; disabled?: boolean }) {
  const [on, setOn] = React.useState(start);
  return <Switch checked={on} onCheckedChange={setOn} label={label} disabled={disabled} />;
}

/** Off and on. Press one to switch it. */
export const offAndOn = () => (
  <div style={row}>
    <Live start={false} label="Notifications, off" />
    <Live start label="Notifications, on" />
  </div>
);

/** Disabled, off and on. */
export const disabled = () => (
  <div style={row}>
    <Live start={false} label="Disabled, off" disabled />
    <Live start label="Disabled, on" disabled />
  </div>
);

function Labelled() {
  const [on, setOn] = React.useState(true);
  return (
    <div style={row}>
      <Switch checked={on} onCheckedChange={setOn} aria-labelledby="sample-switch-label" />
      <span id="sample-switch-label" className="text-sm text-foreground">
        Show completed items
      </span>
    </div>
  );
}

/** With a visible label, tied to the switch by `aria-labelledby`. */
export const withVisibleLabel = () => <Labelled />;
