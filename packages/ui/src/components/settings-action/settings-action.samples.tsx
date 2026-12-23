import { SettingsSwitch } from "../settings-switch/settings-switch";
import { SettingsAction } from "./settings-action";

const panel = "rounded-[8px] border border-border bg-surface p-1";
const width = { maxWidth: 304 } as const;

/** A row that opens something. The arrow says there is more behind it. */
export const basic = () => (
  <div className={panel} style={width}>
    <SettingsAction title="Choose columns" onClick={() => {}} />
  </div>
);

/** With a second line showing the current choice. */
export const withDetail = () => (
  <div className={panel} style={width}>
    <SettingsAction title="Choose columns" detail="5 of 7 shown" onClick={() => {}} />
  </div>
);

/** Under a switch. An action row is always indented, so it lines up with a `sub` switch. */
export const underSwitch = () => (
  <div className={panel} style={width}>
    <SettingsSwitch title="Group by person" checked onChange={() => {}} />
    <SettingsAction title="Order of people" detail="By name" onClick={() => {}} />
  </div>
);
