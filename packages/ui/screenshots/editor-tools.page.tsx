import * as React from "react";
import { createRoot } from "react-dom/client";
import { MarkdownEditor } from "../../plugin-markdown/src";
import { Popover, PopoverContent, PopoverTrigger } from "../src/components/popover/popover";

// The page of editor-tools.spec.ts: one editor with an owner of its text, which a test can read, slow down and change.
export interface Case {
  value: string;
  /** The owner takes a new text this many milliseconds late. */
  late?: number;
  /** The editor is in a popover, which the button "Open" opens. */
  popover?: boolean;
  maxLength?: number;
}

export interface Owner {
  /** Every text `onChange` gave, in order. */
  given: string[];
  /** The text the owner holds now. */
  holds: () => string;
  /** A new text from outside, as a draft that is put back. */
  put: (value: string) => void;
}

function Drawn({ value: first, late, popover, maxLength }: Case) {
  const [value, setValue] = React.useState(first);
  const holds = React.useRef(first);
  const given = React.useRef<string[]>([]);
  const take = (next: string) => {
    holds.current = next;
    setValue(next);
  };
  React.useLayoutEffect(() => {
    (window as unknown as { owner: Owner }).owner = { given: given.current, holds: () => holds.current, put: take };
  });
  const editor = (
    <MarkdownEditor
      aria-label="Words"
      value={value}
      maxLength={maxLength}
      onChange={(next) => {
        given.current.push(next);
        if (late === undefined) take(next);
        else setTimeout(() => take(next), late);
      }}
    />
  );
  return popover ? (
    <Popover>
      <PopoverTrigger>Open</PopoverTrigger>
      <PopoverContent aria-label="Edit" className="w-96 p-2">
        {editor}
      </PopoverContent>
    </Popover>
  ) : (
    editor
  );
}

export function draw(it: Case) {
  createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <div style={{ padding: 16 }}>
        <Drawn {...it} />
      </div>
    </React.StrictMode>,
  );
}
