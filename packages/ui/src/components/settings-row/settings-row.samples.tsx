import { SETTINGS_ROW, SettingsWords } from "./settings-row";

const panel = "rounded-[8px] border border-border bg-surface p-1";

/** The shared row shape and its words, with a plain value on the right. This is what SettingsSwitch and SettingsAction are built from. */
export const words = () => (
  <div className={panel} style={{ maxWidth: 304 }}>
    <div className={SETTINGS_ROW}>
      <SettingsWords title="Language" detail="Used for dates and numbers" />
      <span className="text-sm text-muted">English</span>
    </div>
    <div className={SETTINGS_ROW}>
      <SettingsWords title="Time zone" />
      <span className="text-sm text-muted">Bangkok</span>
    </div>
  </div>
);
