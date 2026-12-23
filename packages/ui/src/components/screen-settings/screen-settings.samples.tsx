import * as React from "react";
import { SettingsAction } from "../settings-action/settings-action";
import { SettingsSwitch } from "../settings-switch/settings-switch";
import { TooltipProvider } from "../tooltip/tooltip";
import { ScreenSettings } from "./screen-settings";

function BoardSettings({ startAdvanced }: { startAdvanced: boolean }) {
  const [open, setOpen] = React.useState(false);
  const [advanced, setAdvanced] = React.useState(startAdvanced);
  const [done, setDone] = React.useState(true);
  const [mine, setMine] = React.useState(false);
  return (
    // In an app, TooltipProvider is mounted once near the top.
    <TooltipProvider>
      <div className="flex items-center justify-between gap-3 rounded-[8px] border border-border bg-surface px-3 py-1.5" style={{ maxWidth: 420 }}>
        <span className="text-sm font-medium text-foreground">Board</span>
        {/* The gear is drawn by ScreenSettings, so the sample marks a wrapper around it for the screenshot test. */}
        <span data-sample-trigger="click" className="inline-flex">
          <ScreenSettings
            label="Board settings"
            advanced={advanced}
            open={open}
            onOpenChange={setOpen}
            footer={<p className="px-2 pt-2 text-xs text-muted max-sm:px-3">These settings are yours. Other people keep their own.</p>}
          >
            <SettingsSwitch title="Advanced mode" detail="Show estimates, dates and dependencies" checked={advanced} onChange={setAdvanced} />
            <SettingsSwitch title="Show finished tasks" checked={done} onChange={setDone} />
            <SettingsSwitch sub title="Only mine" checked={mine} onChange={setMine} />
            <SettingsAction title="Choose columns" detail="5 of 7 shown" onClick={() => setOpen(false)} />
          </ScreenSettings>
        </span>
      </div>
    </TooltipProvider>
  );
}

/** Simple mode. Press the gear: a panel opens under it on a wide screen, and a sheet rises from the bottom on a phone. */
export const simple = () => <BoardSettings startAdvanced={false} />;

/** Advanced mode. The mark beside the gear changes with the mode, in word, drawing and colour. */
export const advanced = () => <BoardSettings startAdvanced />;
