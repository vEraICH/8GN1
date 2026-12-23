import * as React from "react";
import { cn } from "../../lib/cn";
import { SETTINGS_ROW, SettingsWords } from "../settings-row/settings-row";
import { Switch } from "../switch/switch";

/** One on/off row in a {@link ScreenSettings} menu; pressing anywhere on it flips the switch. `sub` indents a row that belongs to the one above. */
export function SettingsSwitch({ title, detail, checked, onChange, sub }: {
  title: string;
  detail?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  sub?: boolean;
}) {
  return (
    <label className={cn(SETTINGS_ROW, "cursor-default hover:bg-hover", sub && "pl-6 max-sm:pl-8")}>
      <SettingsWords title={title} detail={detail} />
      <Switch checked={checked} onCheckedChange={onChange} label={title} />
    </label>
  );
}
