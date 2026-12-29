// The page for a phone, for the Markdown editor (`?show=editor`). The question is one: does a press on a tool leave the
// selection, the focus and the keyboard in the text? A person taps; the page says in words what it sees.
import * as React from "react";
import { MarkdownEditor } from "../../packages/plugin-markdown/src/index";
import "../../packages/plugin-markdown/src/styles.css";

const WORD = "Quayside";

export function Editor() {
  const [value, setValue] = React.useState(`${WORD} works start in May.`);
  const [seen, setSeen] = React.useState({ focus: "elsewhere", chosen: "", mode: "rich" });
  const [at, setAt] = React.useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const editor = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    // What the page sees, a few times a second, and where the first word is, so that a check can touch it.
    const look = () => {
      const root = editor.current!.firstElementChild as HTMLElement | null;
      if (!root) return;
      for (const b of root.querySelectorAll<HTMLElement>("[data-editor-tool]")) b.dataset.b = b.getAttribute("aria-label") ?? b.textContent!;
      for (const m of document.querySelectorAll<HTMLElement>("[role=menu]")) Object.assign(m.dataset, { panel: "", state: "open" });
      const box = root.querySelector("textarea");
      const now = document.activeElement as HTMLElement | null;
      const inText = !!now?.closest("[data-editor-text]");
      const plain = now instanceof HTMLTextAreaElement;
      const next = {
        focus: inText ? "in the text" : "elsewhere",
        chosen: inText ? (plain ? now.value.slice(now.selectionStart, now.selectionEnd) : String(getSelection())).trim() : "",
        mode: box && !box.hidden ? "markdown" : root.querySelector(".ProseMirror") ? "rich" : box ? "preview" : "loading",
      };
      setSeen((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
      let r: DOMRect | null = null;
      const words = root.querySelector(".ProseMirror");
      if (words) {
        const all = document.createTreeWalker(words, NodeFilter.SHOW_TEXT);
        for (let node = all.nextNode() as Text | null; node && !r; node = all.nextNode() as Text | null) {
          if (!node.data.includes(WORD)) continue;
          const range = document.createRange();
          range.setStart(node, node.data.indexOf(WORD));
          range.setEnd(node, node.data.indexOf(WORD) + WORD.length);
          r = range.getBoundingClientRect();
        }
      } else if (box && !box.hidden) {
        // A text box says nothing of where its words are. The first word is at its start, so this is near enough.
        const b = box.getBoundingClientRect(), s = getComputedStyle(box);
        r = new DOMRect(b.x + parseFloat(s.paddingLeft) + 8, b.y + parseFloat(s.paddingTop), 40, parseFloat(s.lineHeight));
      }
      const place = r && { left: r.x + scrollX, top: r.y + scrollY, width: r.width, height: r.height };
      setAt((was) => (JSON.stringify(was) === JSON.stringify(place) ? was : place));
    };
    const t = setInterval(look, 100);
    return () => clearInterval(t);
  }, []);
  // Every line that changes has a fixed height: a page that moves under a finger would spoil the test.
  const line = (name: string, words: string) => <p className="truncate" style={{ height: 20 }}>{name}: <span data-said={name}>{words}</span></p>;
  return (
    <main className="grid gap-3 p-4 text-small role-default">
      <h1 className="text-title role-strong">The Markdown editor</h1>
      {line("focus", seen.focus)}
      {line("chosen", seen.chosen)}
      {line("mode", seen.mode)}
      {line("value", JSON.stringify(value))}
      <div ref={editor}>
        <MarkdownEditor aria-label="Description" value={value} onChange={setValue} />
      </div>
      {/* Where the first word is. It takes no touch itself. Placed in the page and not `fixed`: when the keyboard has
          slid the page, iOS says that a fixed box is higher than it is, by the slide, and the touch goes over the word. */}
      {at && <div aria-hidden data-b="word" style={{ position: "absolute", pointerEvents: "none", ...at }} />}
      <div data-empty className="corner-md border border-dashed border-border p-4 text-center role-subtle">The empty place</div>
      <div style={{ height: 420 }} />
    </main>
  );
}
