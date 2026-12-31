import * as React from "react";
import { createRoot } from "react-dom/client";
import { Markdown, MarkdownEditor } from "../../plugin-markdown/src";
import { Density } from "../src/components/density/density";

// The page of editor-as-read.spec.ts: one editor, and under it the same text as `Markdown` draws it.
export interface Case {
  value: string;
  disabled?: boolean;
  compact?: boolean;
  /** Only the reader, or only the editor. */
  only?: "editor" | "reader";
}

export interface Owner {
  given: string[];
  holds: () => string;
  put: (value: string) => void;
  disable: (disabled: boolean) => void;
}

function Drawn({ value: first, disabled: off, compact, only }: Case) {
  const [value, setValue] = React.useState(first);
  const [disabled, setDisabled] = React.useState(off);
  const holds = React.useRef(first);
  const given = React.useRef<string[]>([]);
  React.useLayoutEffect(() => {
    holds.current = value;
    (window as unknown as { owner: Owner }).owner = { given: given.current, holds: () => holds.current, put: setValue, disable: setDisabled };
  });
  const both = (
    <div className="flex max-w-md flex-col gap-4 p-4">
      {only !== "reader" && (
        <div data-part="editor">
          <MarkdownEditor aria-label="Words" rows={3} value={value} disabled={disabled} onChange={(next) => (given.current.push(next), setValue(next))} />
        </div>
      )}
      {only !== "editor" && (
        <div data-part="reader" className="border border-border px-2 py-1.5">
          <Markdown>{value}</Markdown>
        </div>
      )}
    </div>
  );
  return compact ? <Density value="compact">{both}</Density> : both;
}

export function draw(it: Case) {
  createRoot(document.body.appendChild(document.createElement("div"))).render(<Drawn {...it} />);
}
