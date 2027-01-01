import * as React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger, type TabsProps } from "../src/components/tabs/tabs";

/** What a test asks for: one row of tabs between two buttons. Every button has its own `tabIndex`, because Safari's
 *  engine otherwise passes a button by with the Tab key. */
export type Asked = {
  names?: string[];
  off?: string[];
  fieldset?: boolean;
  rtl?: boolean;
  props?: Omit<TabsProps, "children">;
};

function Row({ names = ["One", "Two", "Three"], off = [], fieldset = false, rtl = false, props = { defaultValue: "One" } }: Asked) {
  const [now, setNow] = React.useState({ names, off, fieldset });
  const [said, setSaid] = React.useState<string[]>([]);
  // The test changes the row while the focus stays where it is.
  React.useEffect(() => {
    (window as unknown as { change: (next: Partial<typeof now>) => void }).change = (next) => flushSync(() => setNow((was) => ({ ...was, ...next })));
  }, []);
  return (
    <div dir={rtl ? "rtl" : "ltr"} style={{ padding: 16, width: 360 }}>
      <button type="button" tabIndex={0}>
        Before
      </button>
      <fieldset disabled={now.fieldset}>
        <Tabs {...props} onValueChange={(next) => (setSaid((was) => [...was, next]), props.onValueChange?.(next))}>
          <TabsList aria-label="Parts">
            {now.names.map((name) => (
              <TabsTrigger key={name} value={name} disabled={now.off.includes(name)}>
                {name}
              </TabsTrigger>
            ))}
          </TabsList>
          {now.names.map((name) => (
            <TabsContent key={name} value={name}>
              Panel {name}
            </TabsContent>
          ))}
        </Tabs>
      </fieldset>
      <button type="button" tabIndex={0}>
        After
      </button>
      <output>{said.join(",")}</output>
    </div>
  );
}

export function draw(asked: Asked = {}) {
  createRoot(document.body.appendChild(document.createElement("div"))).render(<Row {...asked} />);
}
