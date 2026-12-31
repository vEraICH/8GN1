import * as React from "react";
import { createRoot } from "react-dom/client";
import { Button } from "../src/components/button/button";
import { SegmentedButton, SegmentedControl, type SegmentedControlProps } from "../src/components/segmented/segmented";
import { Tabs, TabsContent, TabsList, TabsTrigger, type TabsProps } from "../src/components/tabs/tabs";

/** What a test asks for: a row of tabs or a segmented control, in a box of a given width, on a page that scrolls. */
export type Asked = {
  kind?: "tabs" | "segmented";
  names?: string[];
  /** The box's width. None: the window's. */
  width?: number;
  /** What the row stands in. */
  in?: "block" | "grid" | "flex" | "beside" | "wraps" | "words" | "shut";
  rtl?: boolean;
  size?: SegmentedControlProps["size"];
  off?: string[];
  /** Words above the row that many pixels high, so that the row is below the window's end. */
  below?: number;
  density?: "compact";
  props?: Omit<TabsProps, "children">;
  /** Tabs that run downwards beside a panel with a thing in it that many pixels wide. */
  panel?: number;
};

export const LONG = ["Overview", "Assignments", "Attachments", "Permissions", "Notifications", "History"];

function Row({ kind = "tabs", names = LONG, width, in: where = "block", rtl = false, size, off = [], below = 0, density, props, panel }: Asked) {
  const [chosen, setChosen] = React.useState(props?.value ?? props?.defaultValue ?? names[0]!);
  const [now, setNow] = React.useState({ width, open: where !== "shut", names, count: "" });
  React.useEffect(() => {
    const at = window as unknown as { choose: (value: string) => void; change: (next: Partial<typeof now>) => void };
    at.choose = setChosen;
    at.change = (next) => setNow((was) => ({ ...was, ...next }));
  }, []);
  const row =
    kind === "tabs" ? (
      <Tabs {...props} style={panel ? { display: "flex" } : undefined} value={chosen} onValueChange={setChosen}>
        <TabsList aria-label="Parts" style={panel ? { flexDirection: "column" } : undefined}>
          {now.names.map((name) => (
            <TabsTrigger key={name} value={name} disabled={off.includes(name)}>
              {name}
              {now.count}
            </TabsTrigger>
          ))}
        </TabsList>
        {now.names.map((name) => (
          <TabsContent key={name} value={name}>
            {panel ? <div style={{ width: panel }}>Panel {name}</div> : `Panel ${name}`}
          </TabsContent>
        ))}
      </Tabs>
    ) : (
      <SegmentedControl aria-label="View" size={size}>
        {now.names.map((name) => (
          <SegmentedButton key={name} active={name === chosen} disabled={off.includes(name)} onClick={() => setChosen(name)}>
            {name}
          </SegmentedButton>
        ))}
      </SegmentedControl>
    );
  return (
    <div data-density={density} dir={rtl ? "rtl" : "ltr"} style={{ padding: 16, width: now.width, minHeight: 2000 }}>
      <p style={{ minHeight: below }}>Words above the row.</p>
      {where === "grid" ? (
        <div style={{ display: "grid", gap: 16 }}>{row}</div>
      ) : where === "flex" ? (
        <div style={{ display: "flex", gap: 16 }}>{row}</div>
      ) : where === "words" ? (
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span>Choose which of your tasks are shown in this list, and in which order.</span>
          {row}
        </div>
      ) : where === "beside" || where === "wraps" ? (
        <div style={{ display: "flex", flexWrap: where === "wraps" ? "wrap" : "nowrap", gap: 8, alignItems: "center" }}>
          {row}
          <Button size={size}>Export</Button>
        </div>
      ) : (
        <div hidden={!now.open}>{row}</div>
      )}
      <p>Words below the row.</p>
    </div>
  );
}

export function draw(asked: Asked = {}) {
  // The harness's own line of words is wider than a phone with large text, and would be taken for ours.
  document.querySelector("pre")?.remove();
  createRoot(document.body.appendChild(document.createElement("div"))).render(<Row {...asked} />);
}
