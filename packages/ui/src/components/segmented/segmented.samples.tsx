import * as React from "react";
import { SegmentedButton, SegmentedControl } from "./segmented";

function Views({ items, start, disabledItem }: { items: string[]; start: string; disabledItem?: string }) {
  const [on, setOn] = React.useState(start);
  return (
    <SegmentedControl aria-label="View">
      {items.map((item) => (
        <SegmentedButton key={item} active={on === item} disabled={item === disabledItem} onClick={() => setOn(item)}>
          {item}
        </SegmentedButton>
      ))}
    </SegmentedControl>
  );
}

/** Two choices, one on. Press the other to switch. */
export const twoChoices = () => <Views items={["Hours", "Items"]} start="Hours" />;

/** Three choices. */
export const threeChoices = () => <Views items={["Day", "Week", "Month"]} start="Week" />;

/** One choice disabled. */
export const withDisabled = () => <Views items={["List", "Board", "Timeline"]} start="List" disabledItem="Timeline" />;
