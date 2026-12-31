import * as React from "react";
import { createRoot } from "react-dom/client";
import { MarkdownEditor } from "../../plugin-markdown/src";
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../src/components/dialog/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "../src/components/popover/popover";

// The page of editor-link.spec.ts and editor-escape.spec.ts: one editor, in a box whose width a test can change, in a
// dialog, a popover, a popover in a dialog, or a form.
export interface Case {
  value: string;
  /** The box around the editor, in pixels. */
  width?: number;
  /** The editor is in a dialog, which the button "Open" opens. */
  dialog?: boolean;
  /** The editor is in a popover, which the button "Open" opens. With `dialog` too, the popover is in the dialog, and the
   *  button "Write" opens it. */
  popover?: boolean;
  /** The editor is in a part of the page that scrolls. */
  part?: boolean;
  /** The dialog asks before it closes by Escape: it stays, and counts that it was asked. */
  asks?: boolean;
  /** The editor is in a form. */
  form?: boolean;
  dir?: "rtl";
}

export interface Owner {
  /** Every text `onChange` gave, in order. */
  given: string[];
  /** How often the form around the editor was sent. */
  sent: number;
  holds: () => string;
  put: (value: string) => void;
  /** The box gets this width. */
  narrow: (width: number) => void;
  /** Every key the editor handed on. */
  heard: string[];
  /** How often the dialog that asks was asked. */
  asked: number;
}

function Drawn({ value: first, width: atFirst, dialog, popover, part, asks, form, dir }: Case) {
  const [value, setValue] = React.useState(first);
  const [width, setWidth] = React.useState(atFirst);
  const holds = React.useRef(first);
  const owner = React.useRef<Pick<Owner, "given" | "heard" | "sent" | "asked">>({ given: [], heard: [], sent: 0, asked: 0 });
  React.useLayoutEffect(() => {
    (window as unknown as { owner: Owner }).owner = Object.assign(owner.current, {
      holds: () => holds.current,
      put: (next: string) => {
        holds.current = next;
        setValue(next);
      },
      narrow: setWidth,
    });
  }, []);
  const editor = (
    <div style={{ width }} data-testid="around">
      <MarkdownEditor
        aria-label="Words"
        value={value}
        onChange={(next) => {
          owner.current.given.push(next);
          holds.current = next;
          setValue(next);
        }}
        onKeyDown={(event) => owner.current.heard.push(`${event.ctrlKey || event.metaKey ? "Mod+" : ""}${event.key}`)}
      />
    </div>
  );
  return (
    <div dir={dir}>
      {dialog ? (
        <Dialog>
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent
            onEscapeKeyDown={(event) => {
              if (!asks) return;
              event.preventDefault();
              owner.current.asked++;
            }}
          >
            <DialogHeader>
              <DialogTitle>Edit</DialogTitle>
            </DialogHeader>
            <DialogBody>
              {popover ? (
                <Popover>
                  <PopoverTrigger>Write</PopoverTrigger>
                  <PopoverContent aria-label="Note" className="w-96 p-2">
                    {editor}
                  </PopoverContent>
                </Popover>
              ) : (
                editor
              )}
            </DialogBody>
          </DialogContent>
        </Dialog>
      ) : popover ? (
        <Popover>
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent aria-label="Edit" className="w-96 p-2">
            {editor}
          </PopoverContent>
        </Popover>
      ) : part ? (
        <div data-testid="part" style={{ height: 260, overflow: "auto" }}>
          <p style={{ height: 120 }}>Above.</p>
          {editor}
          <p style={{ height: 120 }}>Below.</p>
        </div>
      ) : form ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            owner.current.sent++;
          }}
        >
          {editor}
          <button>Save</button>
        </form>
      ) : (
        editor
      )}
      <p style={{ marginTop: 240 }}>Elsewhere on the page.</p>
    </div>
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
