import * as React from "react";
import { Button } from "../button/button";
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

/** The four heights, each beside a Button of the same size. */
export const sizes = () => (
  <div className="flex flex-col items-start gap-3">
    {(["xs", "sm", "md", "lg"] as const).map((size) => (
      <div key={size} data-sample-lineup className="flex items-center gap-2">
        <SegmentedControl size={size} aria-label={`View, ${size}`}>
          <SegmentedButton active>List</SegmentedButton>
          <SegmentedButton>Board</SegmentedButton>
        </SegmentedControl>
        <Button size={size} variant="secondary">
          Size {size}
        </Button>
      </div>
    ))}
  </div>
);

/** One choice disabled. */
export const withDisabled = () => <Views items={["List", "Board", "Timeline"]} start="List" disabledItem="Timeline" />;
