import * as React from "react";
import { cn } from "../../lib/cn";
import { SETTINGS_ROW, SettingsWords } from "../settings-row/settings-row";

/** A row in a {@link ScreenSettings} menu that opens something. */
export function SettingsAction({ title, detail, onClick }: { title: string; detail?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={cn(SETTINGS_ROW, "pl-6 hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring max-sm:pl-8")}>
      <SettingsWords title={title} detail={detail} />
      <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 shrink-0 text-muted">
        <path d="m9 18 6-6-6-6" />
      </svg>
    </button>
  );
}
