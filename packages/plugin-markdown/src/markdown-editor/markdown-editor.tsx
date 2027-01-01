"use client";

import * as React from "react";
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, Hint, Popover, PopoverAnchor, PopoverContent, Textarea, TooltipProvider, cn } from "@8gn1/ui";
import { Markdown } from "../markdown/markdown";
import { typedLinkUrl } from "../markdown/markdown-url";
import { RICH_BOX, richRows } from "../rich-box";
import { useClientLayoutEffect, useDescribedBy } from "@8gn1/ui/plugin";
import { BoldIcon, BulletsIcon, CodeBlockIcon, CodeIcon, HeadingIcon, ItalicIcon, LinkIcon, MoreIcon, NumbersIcon, PlusIcon, QuoteIcon, TableIcon, TasksIcon } from "./markdown-editor.icons";
import {
  codeBlock,
  filterSlash,
  handedOut,
  heldTexts,
  linkSelection,
  pastedText,
  runSlash,
  slashToken,
  tableBlock,
  toggleLinePrefix,
  wrapSelection,
  type Edit,
  type SlashCommand,
} from "./markdown-editor.logic";
import { SlashList, boxAt, slashOptionId } from "./markdown-editor.slash";
import { LinkFields } from "./markdown-editor.link";
import { writeAsTyped } from "./markdown-editor.typed";
import { TOUCH, Tool, ToolGroup, ToolLine, ToolRow, keepTheText, keyName, onApple } from "./markdown-editor.toolbar";

/**
 * The one place markdown is WRITTEN. One frame, with a row of tools in it and the text under the row. Two modes:
 *   - **Rich**      a Milkdown editor (lazy-loaded, markdown-editor.rich.tsx). The default — but only for a text it can hand back unchanged.
 *   - **Markdown**  a plain text box; the tools write markdown around the selection, and "/" at the start of a line opens a menu of blocks. The
 *                   switch "MD" turns this mode on and off, and "Preview" beside it draws the text with the shared safe `Markdown`.
 *
 * The per-document safety net: when a text is opened, the rich editor's own parse -> document -> serialize is run on it. Identical (after CRLF -> LF and
 * one trailing newline) and it opens in Rich. Anything else — a `*` bullet, a setext heading, a table with odd spacing — opens in Markdown with a one-line
 * hint and Rich stays off: the rich editor would re-format text its owner never touched. Markdown is the editor of record; its text is the text.
 *
 * Controlled: `value` in, `onChange(value)` out (a string, not an event). Opening Preview, switching modes, focusing and blurring never call `onChange`
 * (so a save with no change writes nothing). HTML is never stored: a paste inserts plain text in every mode. Milkdown is a dynamic import: a page that
 * only reads markdown (`Markdown`) pays nothing, and neither does an editor that never opens.
 *
 * Milkdown is optional. In a project without `@milkdown/kit` the editor is the Markdown mode, with no "MD" switch, and says nothing about it.
 */
export type MarkdownEditorProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  "aria-label": string;
  rows?: number;
  disabled?: boolean;
  autoFocus?: boolean;
  /** Put on the editing box in both modes. Point a visible `<label htmlFor>` at it. */
  id?: string;
  /** Put on the editing box in both modes. In a `Field` whose `htmlFor` is the `id`, its message is named after these by itself. */
  "aria-describedby"?: string;
  /** Put on the editing box in both modes. `true` gives the frame the edge and the focus ring of an invalid `Textarea`. */
  "aria-invalid"?: React.AriaAttributes["aria-invalid"];
  maxLength?: number;
  className?: string;
  /** Called for keys the editor itself did not use (Ctrl+Enter to send, Escape to cancel, …). */
  onKeyDown?: React.KeyboardEventHandler<HTMLElement>;
  /** Passed to the Preview (e.g. to highlight @mentions). */
  decorateText?: (text: string) => React.ReactNode;
};

export const RICH_HINT = "This text uses formatting the rich editor would change, so it opens as plain markdown.";
const RICH_FAILED_HINT = "The rich editor could not be loaded, so this opens as plain markdown.";
/** What the tooltip of the "MD" switch says when the switch cannot be turned off. */
const LOCKED = { no: "Markdown: Rich would change this text", failed: "Markdown: the rich editor could not be loaded" };

type RichModule = typeof import("./markdown-editor.rich");
/** The only place the rich module is imported: a dynamic import, so its (large) chunk is fetched when an editor first opens, never with a page. */
const loadRich = (): Promise<RichModule> => import("./markdown-editor.rich");
const RichEditor = React.lazy(() => loadRich().then((m) => ({ default: m.default })));

/** Set when a client's project has no `@milkdown/kit`. It holds for the whole page, so every editor on it hears of it once and for all. */
let engineAbsent = false;
const absentListeners = new Set<() => void>();
const onEngineAbsent = (listener: () => void) => {
  absentListeners.add(listener);
  return () => void absentListeners.delete(listener);
};
function engineIsAbsent() {
  engineAbsent = true;
  absentListeners.forEach((listener) => listener());
}

type RichStatus = "checking" | "yes" | "no" | "failed";
type RichProfile = import("./markdown-editor.rich").RichProfile;
type Checked = { status: RichStatus; profile: RichProfile | null };
type Mode = "rich" | "markdown";
/** An edit that was written into the text box as typing: the text and the choice on both sides of it. */
type Written = { before: string; after: string; chose: [number, number]; made: [number, number] };
type Run = (value: string, start: number, end: number) => Edit;
type RichId = import("./markdown-editor.rich").RichCommandId;

/** A tool that changes the text: how it is drawn, its key, and what it writes in Markdown mode. */
type ToolItem = { id: RichId | "link"; label: string; Icon: () => React.ReactElement; key?: string; run: Run };

const bold: ToolItem = { id: "bold", label: "Bold", Icon: BoldIcon, key: "B", run: (v, s, e) => wrapSelection(v, s, e, "**", "**", "bold text") };
const italic: ToolItem = { id: "italic", label: "Italic", Icon: ItalicIcon, key: "I", run: (v, s, e) => wrapSelection(v, s, e, "_", "_", "italic text") };
const code: ToolItem = { id: "code", label: "Code", Icon: CodeIcon, key: "E", run: (v, s, e) => wrapSelection(v, s, e, "`", "`", "code") };
/** In Rich it opens a panel instead of writing: see `openLink`. */
const link: ToolItem = { id: "link", label: "Link", Icon: LinkIcon, key: "K", run: linkSelection };
const LISTS: ToolItem[] = [
  { id: "bullets", label: "Bulleted list", Icon: BulletsIcon, run: (v, s, e) => toggleLinePrefix(v, s, e, () => "- ") },
  { id: "numbers", label: "Numbered list", Icon: NumbersIcon, run: (v, s, e) => toggleLinePrefix(v, s, e, (i) => `${i + 1}. `) },
];
/** The blocks, which are in the menu "Insert". */
const BLOCKS: (ToolItem & { id: RichId })[] = [
  { id: "heading", label: "Heading", Icon: HeadingIcon, run: (v, s, e) => toggleLinePrefix(v, s, e, () => "## ") },
  { id: "quote", label: "Quote", Icon: QuoteIcon, run: (v, s, e) => toggleLinePrefix(v, s, e, () => "> ") },
  { id: "codeblock", label: "Code block", Icon: CodeBlockIcon, run: codeBlock },
  { id: "table", label: "Table", Icon: TableIcon, run: tableBlock },
  { id: "tasks", label: "Task list", Icon: TasksIcon, run: (v, s, e) => toggleLinePrefix(v, s, e, () => "- [ ] ") },
];

/** What has the focus and what is chosen now, in the page and in the box, to be given back. For its step Safari takes the
 *  focus off a field of the app's own, and Chrome and Safari take the cursor out of a rich text field, such as another
 *  editor. */
function focusAndChoice(box: HTMLTextAreaElement) {
  const page = box.ownerDocument;
  const inUse = () => {
    let at = page.activeElement;
    while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement;
    return at as (HTMLElement & Partial<HTMLTextAreaElement>) | null;
  };
  const had = inUse();
  const { selectionStart: start, selectionEnd: end, selectionDirection: way } = had ?? {};
  const chosen = [box.selectionStart, box.selectionEnd, box.selectionDirection] as const;
  const choice = page.getSelection();
  const { anchorNode = null, anchorOffset = 0, focusNode = null, focusOffset = 0 } = choice ?? {};
  return () => {
    box.setSelectionRange(...chosen);
    const lost = inUse() !== had;
    if (lost && had?.isConnected) had.focus({ preventScroll: true });
    if (inUse() !== had) return;
    if (typeof start === "number" && typeof end === "number") had?.setSelectionRange?.(start, end, way ?? undefined);
    else if (had?.matches("input[type=email], input[type=number]")) {
      // It tells nobody where its cursor is, and has it again when it gets the focus.
      if (!lost) had.blur();
      had.focus({ preventScroll: true });
    } else if (anchorNode?.isConnected && focusNode?.isConnected) choice?.setBaseAndExtent(anchorNode, anchorOffset, focusNode, focusOffset);
  };
}

/** Holds the place of the rich editor while it loads: the same box at the same height, so the page does not jump. */
const LoadingBox = ({ rows }: { rows: number }) => (
  <div role="status" className={cn(RICH_BOX, "role-subtle")} style={richRows(rows)}>
    Loading editor…
  </div>
);

export const MarkdownEditor = React.forwardRef<HTMLTextAreaElement, MarkdownEditorProps>(function MarkdownEditor(
  { value, onChange, placeholder, "aria-label": ariaLabel, "aria-describedby": given, "aria-invalid": invalid, rows = 8, disabled, autoFocus, id, maxLength, className, onKeyDown, decorateText },
  forwardedRef,
) {
  const describedBy = useDescribedBy(id, given);
  const wrong = invalid === true || invalid === "true";
  const [chosen, setMode] = React.useState<Mode>("rich");
  // Without the engine there is no Rich, whatever was chosen. On a server nothing is known yet.
  const noRich = React.useSyncExternalStore(onEngineAbsent, () => engineAbsent, () => false);
  const mode: Mode = noRich ? "markdown" : chosen;
  const [preview, setPreview] = React.useState(false);
  const previewing = mode === "markdown" && preview;
  const [ready, setReady] = React.useState(false); // the rich editor is there to take a tool
  const [menu, setMenu] = React.useState<"insert" | "more" | null>(null);
  const [moved, setMoved] = React.useState(0); // the groups of tools that are behind "More"
  const [linking, setLinking] = React.useState<(import("./markdown-editor.rich").LinkHere & { turn: number }) | null>(null); // the link panel is open
  const turns = React.useRef(0); // of the panel, so that each opening starts afresh
  const [rich, setRich] = React.useState<RichStatus>("checking");
  // The serializer profile the text being edited was checked under. It lives in this component for as long as the document is open and is never stored.
  const [profile, setProfile] = React.useState<RichProfile>("spaced");
  const [hint, setHint] = React.useState(false); // the text was sent to Markdown mode by the safety net, not chosen
  const [slash, setSlash] = React.useState<{ start: number; query: string; index: number; tail: number } | null>(null);
  const choseByEnter = React.useRef(false);
  const ref = React.useRef<HTMLTextAreaElement | null>(null);
  const pending = React.useRef<{ start: number; end: number } | null>(null);
  const written = React.useRef<Written[]>([]);
  const writing = React.useRef(false); // the `input` event that comes now is the editor's own
  const composing = React.useRef(false); // an input method holds a word in the text box
  const richHandle = React.useRef<import("./markdown-editor.rich").RichHandle | null>(null);
  const [fromRich] = React.useState(handedOut); // what the rich editor wrote
  const [fromBox] = React.useState(handedOut); // what the text box wrote
  const [inBox] = React.useState(() => heldTexts(value)); // what Undo of the text box may give back
  const checkToken = React.useRef(0);
  const listId = React.useId();
  const [spot] = React.useState(boxAt); // where the "/" stands in the text box
  const hintId = React.useId();
  const root = React.useRef<HTMLDivElement | null>(null);
  const text = React.useRef<HTMLDivElement | null>(null);
  const insert = React.useRef<HTMLButtonElement | null>(null);
  const more = React.useRef<HTMLButtonElement | null>(null);
  const linkButton = React.useRef<HTMLButtonElement | null>(null);
  const linkWasOpen = React.useRef(false); // when the press on "Link" began
  const letGo = React.useRef(false); // a finger on "Link" took the focus from the text, and no panel has it yet
  const noClick = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const linkNext = React.useRef(false); // "Link" was chosen in "More": the panel opens when the menu has closed
  const escaped = React.useRef(false); // Escape was the last key or press
  const previewButton = React.useRef<HTMLButtonElement | null>(null);
  const follow = React.useRef(false); // the box that comes next gets the focus, which was in the text
  const menuFromText = React.useRef(false);
  const previewFromText = React.useRef(false);
  const switched = React.useRef(false); // `autoFocus` is for the first box only: the rich text was there, or a person pressed "MD"
  const enterFromTool = React.useRef(false); // the Enter that is held down began beside the text: on a tool, in a menu or in the link panel
  /** A tool, a menu and the link panel hand the focus to the text, and a key that is held repeats there: it would put new lines in place of the chosen words. */
  const onceForATool = (event: React.KeyboardEvent) => {
    if (event.key !== "Enter") return;
    if (!event.repeat) enterFromTool.current = !text.current?.contains(event.target as Node);
    else if (enterFromTool.current) {
      event.preventDefault();
      event.stopPropagation();
    }
  };
  const textHasFocus = () => !!text.current?.contains(document.activeElement);
  // What stands there now, for an answer that comes later: the text or the mode may have changed since it was asked for.
  const now = React.useRef({ value, mode, previewing });
  useClientLayoutEffect(() => {
    now.current = { value, mode, previewing };
  });
  const toMode = (next: Mode) => {
    follow.current = textHasFocus();
    if (next === "rich") setPreview(false);
    setSlash(null);
    setMode(next);
  };

  const setRefs = (el: HTMLTextAreaElement | null) => {
    ref.current = el;
    if (typeof forwardedRef === "function") forwardedRef(el);
    else if (forwardedRef) forwardedRef.current = el;
  };

  // Under the preview the box is out of sight and still there, and the browser's Undo reaches it: by its menu, by a
  // gesture, or by a key pressed outside the editor. What was done is done again at once, so that the text and the
  // browser's history stay as they stood. Heard on the window, on the way down: a client that listens to its form or to
  // the page, to save by itself, must not meet the step in between. To stop it beforehand does not serve: Safari then
  // drops the step all the same.
  useClientLayoutEffect(() => {
    const el = ref.current;
    const page = el?.ownerDocument.defaultView;
    if (!el || !page) return;
    let back = false;
    let restore: (() => void) | null = null; // the focus and the choice, as they were when the step was asked for
    let owed: string[] = [];
    const again = (command: string) => {
      back = true;
      const done = el.ownerDocument.execCommand?.(command);
      back = false;
      return done;
    };
    const stands = () => now.current.value.replace(/\r\n?/g, "\n"); // as a text box holds it
    const settle = () => {
      if (el.value !== stands()) el.value = stands(); // the browser did not put it back, as after a text from outside
      restore?.();
      restore = null;
    };
    const isUnseen = (event: Event) => now.current.previewing && event.composedPath()[0] === el && !!(event as InputEvent).inputType?.startsWith("history");
    const asked = (event: Event) => {
      if (back || !isUnseen(event)) return;
      restore = focusAndChoice(el);
      setTimeout(() => (restore = null)); // a client stopped the step: this is not for a later one
    };
    const putBack = (event: Event) => {
      if (!isUnseen(event)) return;
      if (back) {
        // One of several steps on the way back: React would put its text over it, and the next step would write into that.
        if (el.value !== stands()) event.stopImmediatePropagation();
        return;
      }
      const command = (event as InputEvent).inputType === "historyUndo" ? "redo" : "undo";
      if (owed.length === 0 && again(command)) return settle();
      // Chrome takes no command inside a command, as when a button of the client's own asks for Undo: a moment later it does.
      event.stopImmediatePropagation();
      owed.push(command);
      if (owed.length > 1) return;
      queueMicrotask(() => {
        const commands = owed.reverse();
        owed = [];
        if (!el.isConnected) return; // the step went with the box, and a command would reach another field
        commands.forEach(again);
        settle();
      });
    };
    page.addEventListener("beforeinput", asked, true);
    page.addEventListener("input", putBack, true);
    return () => {
      page.removeEventListener("beforeinput", asked, true);
      page.removeEventListener("input", putBack, true);
    };
  }, [mode]);

  /** The safety net: run the rich editor's own parse -> document -> serialize on `text`. Latest call wins. */
  const check = React.useCallback(async (text: string): Promise<Checked> => {
    const token = ++checkToken.current;
    let result: Checked;
    try {
      const found = await (await loadRich()).richProfileFor(text);
      result = { status: found ? "yes" : "no", profile: found };
    } catch (error) {
      if (error instanceof Error && error.name === "EngineNotInstalled") engineIsAbsent();
      result = { status: "failed", profile: null };
    }
    return token === checkToken.current ? result : { status: "checking", profile: null };
  }, []);

  // On open, and whenever the text changes from somewhere other than the rich editor itself (a reset, typing in Markdown mode): decide whether Rich may be used.
  React.useEffect(() => {
    if (engineAbsent || fromRich.has(value)) return;
    let live = true;
    const delay = mode === "markdown" ? 250 : 0; // typing in Markdown mode: do not re-check on every key
    const t = setTimeout(() => {
      void check(value).then(({ status, profile: found }) => {
        if (!live || status === "checking") return;
        setRich(status);
        if (found) setProfile(found);
        if (status !== "yes") {
          const wasRich = now.current.mode === "rich"; // not `mode`: "MD" may have been pressed since the text changed
          if (wasRich) toMode("markdown");
          setHint((h) => h || wasRich || mode === "rich");
        } else {
          setHint(false);
        }
      });
    }, delay);
    return () => {
      live = false;
      clearTimeout(t);
    };
    // `mode` is read only to decide the debounce and the hint at the moment the text changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, check]);

  // A new value that the box did not write starts its Undo again. Before the screen is drawn, as in the rich text.
  useClientLayoutEffect(() => {
    if (fromBox.has(value)) inBox.add(value);
    else inBox.startWith(value);
  }, [value]);

  // After a programmatic edit the new text is in `value` on the next render; only then can the selection be put where the edit says.
  useClientLayoutEffect(() => {
    const p = pending.current;
    const el = ref.current;
    if (p && el) {
      pending.current = null;
      el.setSelectionRange(p.start, p.end);
    }
  }, [value]);

  // Another box took the place of the one the focus was in.
  useClientLayoutEffect(() => {
    if (!follow.current) return;
    if (mode === "markdown" && !previewing) ref.current?.focus({ preventScroll: true });
    else if (mode === "rich" && ready) richHandle.current?.focus();
    else return;
    follow.current = false;
  }, [mode, previewing, ready]);

  // Closed with no choice, a menu gives the focus to its button. Somebody who opened it from the text goes back there.
  const opened = React.useRef<HTMLButtonElement | null>(null);
  useClientLayoutEffect(() => {
    if (menu) return void (opened.current = menu === "insert" ? insert.current : more.current);
    const button = opened.current;
    opened.current = null;
    const forLink = linkNext.current;
    linkNext.current = false;
    if (forLink && openLink()) return;
    if (button && document.activeElement !== button) richHandle.current?.unmark(); // a press elsewhere closed it
    if (!button || !menuFromText.current) return;
    menuFromText.current = false;
    if (document.activeElement !== button) return;
    if (mode === "rich") richHandle.current?.focus();
    else ref.current?.focus({ preventScroll: true });
  }, [menu, mode]);

  // The panel does not say how it was closed. Heard here before it hears it.
  React.useEffect(() => {
    const key = (event: KeyboardEvent) => void (escaped.current = event.key === "Escape");
    const press = () => void (escaped.current = false);
    window.addEventListener("keydown", key, true);
    window.addEventListener("pointerdown", press, true);
    return () => {
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("pointerdown", press, true);
    };
  }, []);

  // A text from outside takes the place of the one the panel was opened on.
  useClientLayoutEffect(() => {
    if (linking && !fromRich.has(value)) setLinking(null);
  }, [value]);

  /** A tool or a paste changes the text of the box. */
  const apply = (edit: Edit) => {
    const el = ref.current!;
    const next = edit.value.replace(/\r\n?/g, "\n"); // as a text box holds it
    const chose: [number, number] = [el.selectionStart, el.selectionEnd];
    const before = el.value;
    writing.current = true;
    const typed = writeAsTyped(el, { ...edit, value: next });
    writing.current = false;
    pending.current = { start: edit.start, end: edit.end }; // also for an owner who takes the text later
    if (typed) {
      written.current.push({ before, after: next, chose, made: [edit.start, edit.end] });
      el.setSelectionRange(edit.start, edit.end);
    } else {
      fromBox.gave(edit.value);
      onChange(edit.value);
    }
  };

  const run = (fn: Run) => {
    const el = ref.current;
    if (!el) return;
    setSlash(null);
    // An input method that still holds a word, as Android's does with every word, would put the next letter over it.
    if (composing.current) el.blur();
    el.focus({ preventScroll: true }); // at once, while a finger's touch still counts for the keyboard on the screen
    // The box's own text, which has its line breaks as the selection counts them. A last line break that is chosen with
    // the words, as Ctrl/Cmd+A does, stays outside the marks: Markdown reads none that close on a line of their own.
    const text = el.value;
    let end = el.selectionEnd;
    while (end > el.selectionStart && text[end - 1] === "\n") end--;
    apply(fn(text, el.selectionStart, end));
  };

  /** A tool of the row or of the menu, in whichever mode is on. */
  const use = (item: ToolItem) => {
    if (mode === "markdown") run(item.run);
    else if (item.id !== "link") richHandle.current?.run(item.id);
  };

  const options: SlashCommand[] = slash ? filterSlash(slash.query) : [];

  const choose = (cmd: SlashCommand) => {
    const el = ref.current;
    if (!el || !slash) return;
    setSlash(null);
    // The whole of what was typed goes, wherever the cursor has moved back to in it.
    apply(runSlash(value, slash.start, value.length - slash.tail, cmd));
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    pending.current = null; // the person types: an edit the owner never took is forgotten
    const next = e.target.value;
    const how = (e.nativeEvent as InputEvent).inputType ?? "";
    const undone = how === "historyUndo";
    if (previewing && how.startsWith("history")) return; // nothing is undone unseen: React puts the text back
    // A step of the browser's from before the last text from outside. `onChange` is not called, so React puts the text back.
    if (how.startsWith("history") && !inBox.has(next)) return;
    fromBox.gave(next);
    if (undone || how === "historyRedo") {
      // The browser chooses what it wrote over. The person's own choice comes back instead.
      const step = written.current.findLast((one) => (undone ? one.after === value && one.before === next : one.before === value && one.after === next));
      if (step) e.target.setSelectionRange(...(undone ? step.chose : step.made));
    }
    // The menu of "/" is for typing, not for a text that a tool wrote or that came back.
    const tok = writing.current || how === "insertFromPaste" || how.startsWith("history") ? null : slashToken(next, e.target.selectionStart);
    // `tail`: how much stood behind the cursor when the menu opened. All before that was typed after the "/".
    // A letter after the cursor that is deleted makes it less.
    const behind = next.length - e.target.selectionStart;
    const tail = slash && slash.start === tok?.start ? Math.min(slash.tail, behind) : behind;
    setSlash(tok && filterSlash(tok.query).length > 0 ? { start: tok.start, query: tok.query, index: 0, tail } : null);
    onChange(next);
  };

  /** Undo reaches the box also while it is out of sight, as in a part of the page that the app hides. The browser then
   *  writes in it and still gives the old `value`, so nothing above hears of it, and in Safari the next letter brings what
   *  was written: words of the record before. The box gets its text anew. A `value` that is the same would be passed
   *  over, so it changes twice. */
  const handleInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    const text = value.replace(/\r\n?/g, "\n"); // as a text box holds it
    if (!(e.nativeEvent as InputEvent).inputType?.startsWith("history") || el.value !== text || el.getClientRects().length > 0) return;
    el.value = `${text} `;
    el.value = text;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && e.repeat && choseByEnter.current) return void e.preventDefault(); // it chose from the list, and is still held
    if (!e.repeat) choseByEnter.current = false;
    // The keys that make and end a word in Japanese, Chinese or Korean are the input method's. Safari marks them with 229.
    if (e.nativeEvent.isComposing || e.keyCode === 229) {
      onKeyDown?.(e);
      return;
    }
    if (slash && options.length > 0) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const step = e.key === "ArrowDown" ? 1 : -1;
        setSlash({ ...slash, index: (slash.index + step + options.length) % options.length });
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        choseByEnter.current = e.key === "Enter";
        choose(options[Math.min(slash.index, options.length - 1)]!);
        return;
      }
    }
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) {
      const key = e.key.toLowerCase();
      // Code and link take this machine's own key only: on a Mac, Ctrl+E and Ctrl+K move and cut in a text box.
      const command = onApple() ? e.metaKey : e.ctrlKey;
      const item = key === "b" ? bold : key === "i" ? italic : command && key === "e" ? code : command && key === "k" ? link : null;
      if (item) {
        e.preventDefault();
        run(item.run);
        return;
      }
    }
    onKeyDown?.(e);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const plain = e.clipboardData.getData("text/plain");
    const el = e.currentTarget;
    const s = el.selectionStart;
    const end = el.selectionEnd;
    const held = el.value; // as the box holds it, which is how `s` and `end` count
    // A text box takes plain text only, so the browser's own paste stores no HTML, and its Undo takes it back. It cuts
    // to `maxLength`, though, where the editor never did; and of HTML with no plain text beside it, it takes nothing.
    if (plain !== "" && (maxLength === undefined || held.length - (end - s) + plain.length <= maxLength)) return;
    const text = pastedText(plain, e.clipboardData.getData("text/html"));
    e.preventDefault(); // HTML is never stored: whatever came in, only its text goes in
    if (text === "") return; // a picture, say: there is nothing to put over the chosen words
    apply({ value: held.slice(0, s) + text + held.slice(end), start: s + text.length, end: s + text.length });
  };

  /** While only the preview is seen, the keys of Undo and Redo do nothing in the editor. */
  const noUndoUnseen = (event: React.KeyboardEvent) => {
    const key = event.key.toLowerCase();
    if (previewing && !event.altKey && ((key === "z" && (event.ctrlKey || event.metaKey)) || (key === "y" && event.ctrlKey))) event.preventDefault();
  };

  const chooseRich = async () => {
    // Entering Rich re-checks the text as it is NOW (it may have been edited in Markdown mode since the last check).
    setRich("checking");
    let asked: string;
    let answer: Checked;
    do {
      asked = now.current.value;
      answer = await check(asked);
      if (answer.status === "checking") return;
    } while (asked !== now.current.value); // the text changed meanwhile: that answer was not about this one
    const { status, profile: found } = answer;
    setRich(status);
    if (found) setProfile(found);
    if (status === "yes") {
      setHint(false);
      toMode("rich");
    } else {
      setHint(true);
    }
  };

  const richBusy = mode === "rich" && rich !== "yes";
  // While the engine loads, and while the preview is shown, the tools are drawn and off.
  const off = disabled || previewing || (mode === "rich" && (richBusy || !ready));
  // A menu or a panel that was open when the tools went off does not open again by itself when they come back.
  if (menu && off) setMenu(null);
  if (linking && (off || mode !== "rich")) setLinking(null);
  const locked = mode === "markdown" && (rich === "no" || rich === "failed") ? rich : null;
  const hinted = !noRich && hint && locked !== null;

  function openLink() {
    // A `<fieldset disabled>` around the editor switches its tools off; then the key does nothing either.
    if (off || mode !== "rich" || linkButton.current?.matches(":disabled")) return false;
    const here = richHandle.current?.linkHere();
    richHandle.current?.unmark(); // the panel looks the same from "More" as from the row
    if (!here) return false;
    escaped.current = false;
    letGo.current = false;
    setLinking({ ...here, turn: ++turns.current });
    return true;
  }
  /** The focus is on nothing, or on the dialog around the editor. */
  const isNowhere = (at: Element | null) => !at || at === document.body || at.contains(root.current);
  /** The finger on "Link" opened no panel: it slid off, began to scroll, was held, or no link can stand here. The text has
   *  the focus and the choice again, unless the person has gone elsewhere. */
  const takeBack = () => {
    clearTimeout(noClick.current);
    if (!letGo.current) return;
    letGo.current = false;
    if (isNowhere(document.activeElement)) richHandle.current?.focus();
    richHandle.current?.unmark();
  };
  /** After "Apply" and "Remove": the text has the focus, and its choice. */
  const linkDone = () => {
    richHandle.current?.focus();
    setLinking(null);
  };
  const applyLink = (typed: string) => {
    const words = typed.trim();
    // Nothing was changed: a link from a text keeps its address as it is written there.
    if (words === "" || words !== linking!.href) {
      const href = typedLinkUrl(words);
      if (!href) return false;
      richHandle.current?.setLink(href, words);
    }
    linkDone();
    return true;
  };
  /** The panel closed by itself. After Escape the focus is on a button or nowhere: it goes back to the text. After a press
   *  somewhere else it stays where the person put it. */
  const linkClosed = () => {
    const at = document.activeElement;
    const nowhere = isNowhere(at);
    setLinking(null);
    if (at === linkButton.current || at === more.current || at?.closest("[data-editor-link]") || (escaped.current && nowhere)) richHandle.current?.focus();
  };

  const tool = (item: ToolItem) => (
    <Tool key={item.id} name={item.label} keys={item.key && keyName(item.key)} disabled={off} onClick={() => use(item)}>
      <item.Icon />
    </Tool>
  );

  const pressMD = () => {
    if (locked) return;
    switched.current = true;
    if (mode === "rich") {
      setHint(false);
      toMode("markdown");
    } else void chooseRich();
  };

  const pressPreview = () => {
    const here = root.current!.contains(document.activeElement) || document.activeElement === document.body;
    if (!preview) {
      previewFromText.current = textHasFocus();
      // The text box is about to go out of sight, and the focus cannot stay on it.
      if (previewFromText.current) previewButton.current?.focus({ preventScroll: true });
    } else {
      follow.current = here && previewFromText.current;
      previewFromText.current = false;
    }
    setSlash(null);
    setPreview(!preview);
  };

  const word = cn(TOUCH, "gap-1 px-1.5 max-sm:gap-0.5 max-sm:px-0.5"); // a button with a word in it
  const openMenu = (which: "insert" | "more", open: boolean) => {
    if (open) {
      menuFromText.current = textHasFocus();
      setSlash(null);
      if (mode === "rich") richHandle.current?.setAside();
    }
    setMenu(open ? which : null);
  };
  const leaveByTab = (event: React.KeyboardEvent) => {
    if (event.key === "Tab") menuFromText.current = false; // the person goes on from the button
  };

  const md = (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      data-editor-tool=""
      aria-label="Markdown (MD)"
      pressed={mode === "markdown"}
      aria-disabled={locked ? true : undefined}
      aria-describedby={hinted ? hintId : undefined}
      className={cn(word, "aria-disabled:cursor-not-allowed aria-disabled:opacity-60 aria-disabled:active:scale-100")}
      onMouseDown={keepTheText}
      onClick={pressMD}
    >
      MD
    </Button>
  );

  return (
    <div ref={root} data-8gn1-markdown-editor="" className={cn("flex flex-col", className)} onKeyDownCapture={(event) => (noUndoUnseen(event), onceForATool(event))}>
      {/* The frame is the edge and the ring of the text box inside it, so it says what that box says when it is invalid. */}
      <div
        className={cn(
          "border bg-surface corner-sm has-[[data-editor-text]:focus-within]:outline-2",
          wrong
            ? "border-danger forced-edge-2 has-[[data-editor-text]:focus-within]:outline-danger/30"
            : "border-border-strong has-[[data-editor-text]:focus-within]:border-primary has-[[data-editor-text]:focus-within]:outline-ring",
        )}
      >
        <Popover open={linking !== null} onOpenChange={(next) => void (next ? openLink() : linkClosed())}>
          {/* The editor brings this for the tooltips of its own row, so that a client need not have one. */}
          <TooltipProvider>
            <ToolRow
              className="border-b border-border p-1 max-sm:px-0.5"
              of={`${mode} ${noRich}`}
              onMoved={(count) => {
                if (count === moved) return;
                setMoved(count);
                setMenu((open) => (open === "more" ? null : open)); // it may have gone, or hold other things
              }}
              mark={
                <PopoverAnchor asChild>
                  <span data-link-mark="" aria-hidden="true" className="pointer-events-none absolute" />
                </PopoverAnchor>
              }
            >
              {[bold, italic].map(tool)}
              <ToolGroup moves={2}>
                {tool(code)}
                {mode === "rich" ? (
                  <Tool
                    ref={linkButton}
                    data-link=""
                    name={link.label}
                    keys={keyName(link.key!)}
                    disabled={off}
                    aria-haspopup="dialog"
                    aria-expanded={linking !== null}
                    onPointerDown={(event) => {
                      clearTimeout(noClick.current);
                      linkWasOpen.current = linking !== null;
                      // An iPhone keeps the Shift of its keyboard from the text to the field, and the address begins with a
                      // capital (#670). The text lets the focus go here, and the field takes it at the click: a keyboard anew.
                      if (linking === null && event.pointerType !== "mouse" && textHasFocus()) {
                        richHandle.current?.setAside();
                        (document.activeElement as HTMLElement).blur();
                        letGo.current = true;
                      }
                    }}
                    onPointerCancel={takeBack}
                    onPointerUp={(event) => {
                      if (!letGo.current) return;
                      const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
                      const slidOff = event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
                      // Off the button at once, while the touch still counts for the keyboard. On it the click is to come, but
                      // not after a long press.
                      if (slidOff) takeBack();
                      else noClick.current = setTimeout(takeBack, 500);
                    }}
                    onKeyDown={() => (linkWasOpen.current = linking !== null)}
                    onClick={() => {
                      // The press that would open it again has just closed it.
                      if (linkWasOpen.current) linkDone();
                      else if (!openLink()) takeBack();
                      linkWasOpen.current = false;
                    }}
                  >
                    <link.Icon />
                  </Tool>
                ) : (
                  tool(link)
                )}
              </ToolGroup>
              <ToolGroup moves={1}>
                <ToolLine />
                {LISTS.map(tool)}
              </ToolGroup>
              <DropdownMenu open={menu === "insert"} onOpenChange={(next) => openMenu("insert", next)}>
                <DropdownMenuTrigger asChild>
                  <Button ref={insert} type="button" variant="ghost" size="sm" data-editor-tool="" data-insert="" disabled={off} className={cn(word, "shrink-0")} onMouseDown={keepTheText}>
                    <PlusIcon />
                    Insert
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" onKeyDown={leaveByTab}>
                  {BLOCKS.map((item) => (
                    <DropdownMenuItem key={item.id} onSelect={() => use(item)}>
                      <item.Icon />
                      {item.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <DropdownMenu open={menu === "more"} onOpenChange={(next) => openMenu("more", next)}>
                <div data-more="" hidden className="flex shrink-0">
                  <DropdownMenuTrigger asChild>
                    <Tool ref={more} name="More" disabled={off}>
                      <MoreIcon />
                    </Tool>
                  </DropdownMenuTrigger>
                </div>
                <DropdownMenuContent align="start" onKeyDown={leaveByTab}>
                  {moved > 1
                    ? [code, link].map((item) => (
                        <DropdownMenuItem key={item.id} onSelect={() => (item.id === "link" && mode === "rich" ? (linkNext.current = true) : use(item))}>
                          <item.Icon />
                          {item.label}
                        </DropdownMenuItem>
                      ))
                    : null}
                  {moved > 1 ? <DropdownMenuSeparator /> : null}
                  {LISTS.map((item) => (
                    <DropdownMenuItem key={item.id} onSelect={() => use(item)}>
                      <item.Icon />
                      {item.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <div data-tools-end="" className="ms-auto flex shrink-0 items-center gap-0.5 max-sm:gap-px">
                {mode === "markdown" ? (
                  <Button
                    ref={previewButton}
                    type="button"
                    variant="ghost"
                    size="sm"
                    data-editor-tool=""
                    pressed={previewing}
                    className={word}
                    onMouseDown={keepTheText}
                    onClick={pressPreview}
                  >
                    Preview
                  </Button>
                ) : null}
                {noRich ? null : locked ? <Hint label={LOCKED[locked]}>{md}</Hint> : <Hint label="Markdown">{md}</Hint>}
              </div>
            </ToolRow>
          </TooltipProvider>
          {/* Above the row, so that the chosen words stay in sight. It goes below where there is no room. */}
          <PopoverContent aria-label="Link" side="top" align="start" className="w-80 p-2" data-editor-link="">
            {linking ? <LinkFields key={linking.turn} start={linking.href} removable={linking.linked} onApply={applyLink} onRemove={() => (richHandle.current?.removeLink(), linkDone())} /> : null}
          </PopoverContent>
        </Popover>
        <div ref={text} data-editor-text="" className="relative">
          {mode === "rich" ? (
            richBusy ? (
              <LoadingBox rows={rows} />
            ) : (
              <React.Suspense fallback={<LoadingBox rows={rows} />}>
                <RichEditor
                  blocks={BLOCKS}
                  key={profile}
                  profile={profile}
                  value={value}
                  onChange={(next) => {
                    fromRich.gave(next);
                    onChange(next);
                  }}
                  aria-label={ariaLabel}
                  aria-describedby={describedBy}
                  aria-invalid={invalid}
                  id={id}
                  rows={rows}
                  disabled={disabled}
                  autoFocus={autoFocus && !switched.current}
                  onKeyDown={(event) => {
                    const command = onApple() ? event.metaKey : event.ctrlKey;
                    if (command && !event.shiftKey && !event.altKey && event.key.toLowerCase() === "k" && !event.nativeEvent.isComposing && !event.defaultPrevented) {
                      event.preventDefault(); // the browser's own is its search field
                      openLink();
                    } else onKeyDown?.(event);
                  }}
                  onReady={(h) => {
                    richHandle.current = h;
                    if (h) switched.current = true;
                    setReady(h !== null);
                  }}
                />
              </React.Suspense>
            )
          ) : (
            <>
              <Textarea
                ref={setRefs}
                id={id}
                aria-label={ariaLabel}
                aria-describedby={describedBy}
                aria-invalid={invalid}
                aria-controls={slash && options.length > 0 ? listId : undefined}
                aria-activedescendant={slash && options.length > 0 ? slashOptionId(listId, options[Math.min(slash.index, options.length - 1)]!) : undefined}
                aria-expanded={slash && options.length > 0 ? true : undefined}
                rows={rows}
                value={value}
                placeholder={placeholder}
                disabled={disabled}
                autoFocus={autoFocus && !switched.current}
                maxLength={maxLength}
                spellCheck
                // Under the preview the box takes no room and is not seen, but is drawn: Firefox ends the box's Undo when it
                // is not. `!` also beats the height a person dragged it to, which comes back with the box.
                style={previewing ? { visibility: "hidden" } : undefined}
                // The frame draws the border and the focus ring.
                className={cn("block rounded-none border-0 bg-transparent font-mono focus-visible:outline-none!", previewing && "m-0! h-0! min-h-0! border-0! p-0!")}
                onChange={handleChange}
                onInput={handleInput}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                onCompositionStart={() => (composing.current = true)}
                onCompositionEnd={() => (composing.current = false)}
                onBlur={() => setSlash(null)}
              />
              {previewing ? (
                <div role="group" aria-label="Preview" className="min-h-16 px-2 py-1.5">
                  {value.trim() === "" ? <p className="text-body role-subtle">Nothing to preview yet.</p> : <Markdown decorateText={decorateText}>{value}</Markdown>}
                </div>
              ) : null}
              {slash && options.length > 0 ? (
                <SlashList id={listId} options={options} index={Math.min(slash.index, options.length - 1)} onChoose={(option) => choose(options.find((one) => one.id === option.id)!)} onLeave={() => setSlash(null)} at={() => ref.current && spot(ref.current, slash.start)} />
              ) : null}
            </>
          )}
        </div>
      </div>
      {hinted ? (
        <p id={hintId} role="status" className="pt-2 text-small role-subtle">
          {locked === "failed" ? RICH_FAILED_HINT : RICH_HINT}
        </p>
      ) : null}
    </div>
  );
});
