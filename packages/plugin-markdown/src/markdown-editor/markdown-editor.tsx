"use client";

import * as React from "react";
import { Button, Tabs, TabsContent, TabsList, TabsTrigger, Textarea, cn } from "@8gn1/ui";
import { Markdown } from "../markdown/markdown";
import { RICH_BOX, richRows } from "../look/rich-box";
import { useClientLayoutEffect } from "../use-client-layout-effect";
import {
  codeBlock,
  filterSlash,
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

/**
 * The one place markdown is WRITTEN. Three modes, as tabs:
 *   - **Rich**    a Milkdown editor (lazy-loaded, markdown-editor.rich.tsx). The default — but only for a text it can hand back unchanged.
 *   - **Write**   a plain text box with a toolbar that inserts markdown around the selection and a "/" menu that inserts the same blocks as text.
 *   - **Preview** the shared safe `Markdown`.
 *
 * The per-document safety net: when a text is opened, the rich editor's own parse -> document -> serialize is run on it. Identical (after CRLF -> LF and
 * one trailing newline) and it opens in Rich. Anything else — a `*` bullet, a setext heading, a table with odd spacing — opens in Write with a one-line
 * hint and Rich stays off: the rich editor would re-format text its owner never touched. Write is the editor of record; its text is the text.
 *
 * Controlled: `value` in, `onChange(value)` out (a string, not an event). Opening Preview, switching modes, focusing and blurring never call `onChange`
 * (so a save with no change writes nothing). HTML is never stored: a paste inserts plain text in every mode. Milkdown is a dynamic import: a page that
 * only reads markdown (`Markdown`) pays nothing, and neither does an editor that never opens.
 *
 * Milkdown is optional. In a project without `@milkdown/kit` the editor has Write and Preview, and says nothing about it.
 */
export type MarkdownEditorProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  "aria-label": string;
  rows?: number;
  disabled?: boolean;
  autoFocus?: boolean;
  /** Put on the editing box in Rich and in Write. Point a visible `<label htmlFor>` at it. */
  id?: string;
  maxLength?: number;
  className?: string;
  /** Called for keys the editor itself did not use (Ctrl+Enter to send, Escape to cancel, …). */
  onKeyDown?: React.KeyboardEventHandler<HTMLElement>;
  /** Passed to the Preview (e.g. to highlight @mentions). */
  decorateText?: (text: string) => React.ReactNode;
};

export const RICH_HINT = "This text uses formatting the rich editor would change, so it opens as plain markdown.";
const RICH_FAILED_HINT = "The rich editor could not be loaded, so this opens as plain markdown.";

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
type Mode = "rich" | "write" | "preview";

type ToolbarItem = { id: string; label: string; glyph: React.ReactNode; run: (v: string, s: number, e: number) => Edit };

const TOOLBAR: ToolbarItem[] = [
  { id: "bold", label: "Bold", glyph: <strong>B</strong>, run: (v, s, e) => wrapSelection(v, s, e, "**", "**", "bold text") },
  { id: "italic", label: "Italic", glyph: <em>I</em>, run: (v, s, e) => wrapSelection(v, s, e, "_", "_", "italic text") },
  { id: "code", label: "Code", glyph: <code>{"</>"}</code>, run: (v, s, e) => wrapSelection(v, s, e, "`", "`", "code") },
  { id: "link", label: "Link", glyph: <span>Link</span>, run: linkSelection },
  { id: "heading", label: "Heading", glyph: <span>H</span>, run: (v, s, e) => toggleLinePrefix(v, s, e, () => "## ") },
  { id: "bullets", label: "Bulleted list", glyph: <span>• List</span>, run: (v, s, e) => toggleLinePrefix(v, s, e, () => "- ") },
  { id: "numbers", label: "Numbered list", glyph: <span>1. List</span>, run: (v, s, e) => toggleLinePrefix(v, s, e, (i) => `${i + 1}. `) },
  { id: "tasks", label: "Task list", glyph: <span>☐ Tasks</span>, run: (v, s, e) => toggleLinePrefix(v, s, e, () => "- [ ] ") },
  { id: "quote", label: "Quote", glyph: <span>“ Quote</span>, run: (v, s, e) => toggleLinePrefix(v, s, e, () => "> ") },
  { id: "codeblock", label: "Code block", glyph: <span>{"{ }"}</span>, run: codeBlock },
  { id: "table", label: "Table", glyph: <span>Table</span>, run: tableBlock },
];

const RICH_TOOLBAR: { id: import("./markdown-editor.rich").RichCommandId; label: string; glyph: React.ReactNode }[] = [
  { id: "bold", label: "Bold", glyph: <strong>B</strong> },
  { id: "italic", label: "Italic", glyph: <em>I</em> },
  { id: "code", label: "Code", glyph: <code>{"</>"}</code> },
  { id: "heading", label: "Heading", glyph: <span>H</span> },
  { id: "bullets", label: "Bulleted list", glyph: <span>• List</span> },
  { id: "numbers", label: "Numbered list", glyph: <span>1. List</span> },
  { id: "quote", label: "Quote", glyph: <span>“ Quote</span> },
  { id: "codeblock", label: "Code block", glyph: <span>{"{ }"}</span> },
  { id: "table", label: "Table", glyph: <span>Table</span> },
];

/** Holds the place of the rich editor while it loads: the same box at the same height, so the page does not jump. */
const LoadingBox = ({ rows }: { rows: number }) => (
  <div role="status" className={cn(RICH_BOX, "role-subtle")} style={richRows(rows)}>
    Loading editor…
  </div>
);

export const MarkdownEditor = React.forwardRef<HTMLTextAreaElement, MarkdownEditorProps>(function MarkdownEditor(
  { value, onChange, placeholder, "aria-label": ariaLabel, rows = 8, disabled, autoFocus, id, maxLength, className, onKeyDown, decorateText },
  forwardedRef,
) {
  const [chosen, setMode] = React.useState<Mode>("rich");
  // Without the engine there is no Rich, whatever was chosen. On a server nothing is known yet.
  const noRich = React.useSyncExternalStore(onEngineAbsent, () => engineAbsent, () => false);
  const mode: Mode = noRich && chosen === "rich" ? "write" : chosen;
  const [rich, setRich] = React.useState<RichStatus>("checking");
  // The serializer profile the text being edited was checked under. It lives in this component for as long as the document is open and is never stored.
  const [profile, setProfile] = React.useState<RichProfile>("spaced");
  const [hint, setHint] = React.useState(false); // the text was sent to Write by the safety net, not chosen
  const [slash, setSlash] = React.useState<{ start: number; query: string; index: number } | null>(null);
  const ref = React.useRef<HTMLTextAreaElement | null>(null);
  const pending = React.useRef<{ start: number; end: number } | null>(null);
  const richHandle = React.useRef<import("./markdown-editor.rich").RichHandle | null>(null);
  const emittedByRich = React.useRef<string | null>(null);
  const checkToken = React.useRef(0);
  const listId = React.useId();

  const setRefs = (el: HTMLTextAreaElement | null) => {
    ref.current = el;
    if (typeof forwardedRef === "function") forwardedRef(el);
    else if (forwardedRef) forwardedRef.current = el;
  };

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

  // On open, and whenever the text changes from somewhere other than the rich editor itself (a reset, typing in Write): decide whether Rich may be used.
  React.useEffect(() => {
    if (engineAbsent || value === emittedByRich.current) return;
    let live = true;
    const delay = mode === "write" ? 250 : 0; // typing in Write: do not re-check on every key
    const t = setTimeout(() => {
      void check(value).then(({ status, profile: found }) => {
        if (!live || status === "checking") return;
        setRich(status);
        if (found) setProfile(found);
        if (status !== "yes") {
          setMode((m) => (m === "rich" ? "write" : m));
          setHint((h) => h || mode === "rich");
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

  // After a programmatic edit the new text is in `value` on the next render; only then can the selection be put where the edit says.
  useClientLayoutEffect(() => {
    const p = pending.current;
    const el = ref.current;
    if (p && el) {
      pending.current = null;
      el.focus();
      el.setSelectionRange(p.start, p.end);
    }
  }, [value]);

  const apply = (edit: Edit) => {
    pending.current = { start: edit.start, end: edit.end };
    onChange(edit.value);
  };

  const run = (fn: (v: string, s: number, e: number) => Edit) => {
    const el = ref.current;
    if (!el) return;
    apply(fn(value, el.selectionStart, el.selectionEnd));
  };

  const options: SlashCommand[] = slash ? filterSlash(slash.query) : [];

  const choose = (cmd: SlashCommand) => {
    const el = ref.current;
    if (!el || !slash) return;
    setSlash(null);
    apply(runSlash(value, slash.start, el.selectionStart, cmd));
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const next = e.target.value;
    const tok = slashToken(next, e.target.selectionStart);
    setSlash(tok && filterSlash(tok.query).length > 0 ? { start: tok.start, query: tok.query, index: 0 } : null);
    onChange(next);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (slash && options.length > 0) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const step = e.key === "ArrowDown" ? 1 : -1;
        setSlash({ ...slash, index: (slash.index + step + options.length) % options.length });
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        choose(options[Math.min(slash.index, options.length - 1)]!);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setSlash(null);
        return;
      }
    }
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) {
      const key = e.key.toLowerCase();
      const item = key === "b" ? TOOLBAR[0] : key === "i" ? TOOLBAR[1] : null;
      if (item) {
        e.preventDefault();
        run(item.run);
        return;
      }
    }
    onKeyDown?.(e);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const text = pastedText(e.clipboardData.getData("text/plain"), e.clipboardData.getData("text/html"));
    e.preventDefault(); // HTML is never stored: whatever came in, only its text goes in
    const el = e.currentTarget;
    const s = el.selectionStart;
    const end = el.selectionEnd;
    apply({ value: value.slice(0, s) + text + value.slice(end), start: s + text.length, end: s + text.length });
  };

  const chooseMode = async (next: Mode) => {
    if (next !== "rich") {
      setHint(false);
      setMode(next);
      return;
    }
    // Entering Rich re-checks the text as it is NOW (it may have been edited in Write since the last check).
    setRich("checking");
    const { status, profile: found } = await check(value);
    if (status === "checking") return;
    setRich(status);
    if (found) setProfile(found);
    if (status === "yes") {
      setHint(false);
      emittedByRich.current = null;
      setMode("rich");
    } else {
      setHint(true);
    }
  };

  const richBusy = mode === "rich" && rich !== "yes";

  return (
    <Tabs data-8gn1-markdown-editor="" value={mode} onValueChange={(v) => void chooseMode(v as Mode)} className={cn("flex flex-col", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border">
        <TabsList className="border-b-0">
          {noRich ? null : (
            <TabsTrigger value="rich" disabled={rich === "no" || rich === "failed"}>
              Rich
            </TabsTrigger>
          )}
          <TabsTrigger value="write">Write</TabsTrigger>
          <TabsTrigger value="preview">Preview</TabsTrigger>
        </TabsList>
        {mode === "write" ? (
          <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-0.5 pb-1">
            {TOOLBAR.map((t) => (
              <Button key={t.id} type="button" variant="ghost" size="sm" aria-label={t.label} title={t.label} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={() => run(t.run)}>
                {t.glyph}
              </Button>
            ))}
          </div>
        ) : null}
        {mode === "rich" && rich === "yes" ? (
          <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-0.5 pb-1">
            {RICH_TOOLBAR.map((t) => (
              <Button key={t.id} type="button" variant="ghost" size="sm" aria-label={t.label} title={t.label} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={() => richHandle.current?.run(t.id)}>
                {t.glyph}
              </Button>
            ))}
          </div>
        ) : null}
      </div>
      {!noRich && hint && (rich === "no" || rich === "failed") ? (
        <p role="status" className="pt-2 text-small role-subtle">
          {rich === "failed" ? RICH_FAILED_HINT : RICH_HINT}
        </p>
      ) : null}
      {noRich ? null : (
        <TabsContent value="rich" className="pt-2">
          {richBusy ? (
            <LoadingBox rows={rows} />
          ) : (
            <React.Suspense fallback={<LoadingBox rows={rows} />}>
              <RichEditor
                key={profile}
                profile={profile}
                value={value}
                onChange={(md) => {
                  emittedByRich.current = md;
                  onChange(md);
                }}
                aria-label={ariaLabel}
                id={id}
                rows={rows}
                disabled={disabled}
                autoFocus={autoFocus}
                onKeyDown={onKeyDown}
                onReady={(h) => {
                  richHandle.current = h;
                }}
              />
            </React.Suspense>
          )}
        </TabsContent>
      )}
      <TabsContent value="write" className="relative pt-2">
        <Textarea
          ref={setRefs}
          id={id}
          aria-label={ariaLabel}
          aria-controls={slash && options.length > 0 ? listId : undefined}
          aria-expanded={slash && options.length > 0 ? true : undefined}
          rows={rows}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          autoFocus={autoFocus}
          maxLength={maxLength}
          spellCheck
          className="block font-mono"
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onBlur={() => setSlash(null)}
        />
        {slash && options.length > 0 ? (
          <ul
            id={listId}
            role="listbox"
            aria-label="Insert a block"
            className="absolute left-2 top-full z-20 -mt-1 w-56 corner-md border border-border bg-surface p-1 shadow-overlay"
          >
            {options.map((c, i) => (
              <li
                key={c.id}
                role="option"
                aria-selected={i === slash.index}
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(c);
                }}
                className={cn("flex cursor-pointer items-baseline justify-between gap-2 corner-sm px-2 py-1 text-small role-default", i === slash.index && "bg-hover")}
              >
                <span>{c.label}</span>
                <code className="font-mono text-caption role-subtle">{c.hint}</code>
              </li>
            ))}
          </ul>
        ) : null}
      </TabsContent>
      <TabsContent value="preview" className="min-h-16 pt-2">
        {value.trim() === "" ? <p className="text-body role-subtle">Nothing to preview yet.</p> : <Markdown decorateText={decorateText}>{value}</Markdown>}
      </TabsContent>
    </Tabs>
  );
});
