import * as React from "react";

/** The shared shape of {@link SettingsSwitch} and {@link SettingsAction}. Internal: not exported from the package. */
export const SETTINGS_ROW = "flex w-full items-center justify-between gap-3 rounded-[6px] px-2 py-1.5 text-left max-sm:min-h-12 max-sm:px-3";

export function SettingsWords({ title, detail }: { title: string; detail?: string }) {
  return (
    <span className="min-w-0">
      <span className="block text-sm text-foreground max-sm:text-[16px]">{title}</span>
      {detail ? <span className="block text-xs text-muted">{detail}</span> : null}
    </span>
  );
}
