// The page for a phone, for the Markdown editor (`?show=editor`). The question is one: does a press on a tool leave the
// selection, the focus and the keyboard in the text? A person taps; the page says in words what it sees.
// For the link and the slash there is: `narrow`, a box in which "Link" goes behind "More"; `slash`, an empty text with a
// long page below it; `in=dialog`, the editor in a dialog that the button "Write" opens.
import * as React from "react";
import { MarkdownEditor } from "../../packages/plugin-markdown/src/index";
import { Button } from "../../packages/ui/src/components/button/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "../../packages/ui/src/components/dialog/dialog";
import "../../packages/plugin-markdown/src/styles.css";

const WORD = "Quayside";
const q = new URLSearchParams(location.search);
/** Can a person see it? It has a size, and neither it nor anything around it hides it or makes it see-through. */
const isSeen = (e: Element | null | undefined) => {
  if (!e?.getBoundingClientRect().height || getComputedStyle(e).visibility === "hidden") return false;
  for (let at: Element | null = e; at; at = at.parentElement) if (Number(getComputedStyle(at).opacity) < 0.1) return false;
  return true;
};

export function Editor() {
  const [value, setValue] = React.useState(q.has("slash") ? "" : `${WORD} works start in May.`);
  const [seen, setSeen] = React.useState({ focus: "elsewhere", chosen: "", mode: "rich", address: "", slash: "", where: "" });
  const [at, setAt] = React.useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const editor = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    // What the page sees, a few times a second, and where the first word is, so that a check can touch it.
    const look = () => {
      const root = editor.current?.firstElementChild as HTMLElement | null | undefined;
      if (!root) return;
      for (const b of root.querySelectorAll<HTMLElement>("[data-editor-tool]")) b.dataset.b = b.getAttribute("aria-label") ?? b.textContent!;
      for (const m of document.querySelectorAll<HTMLElement>("[role=menu]")) Object.assign(m.dataset, { panel: "", state: "open" });
      // The link panel, its field and its buttons, and the list that "/" opens, with its entries.
      const link = [...document.querySelectorAll<HTMLElement>("[role=dialog]")].find((e) => e.querySelector('[aria-label="Address"]') && e.getBoundingClientRect().width);
      const address = link?.querySelector<HTMLInputElement>('[aria-label="Address"]');
      if (link && address) {
        link.dataset.b = "LinkPanel";
        address.dataset.b = "Address";
        for (const b of link.querySelectorAll<HTMLElement>("button")) b.dataset.b = b.textContent!;
      }
      const list = [...document.querySelectorAll<HTMLElement>("[role=listbox]")].find((e) => e.getBoundingClientRect().width);
      if (list) {
        list.dataset.b = "Slash";
        for (const o of list.querySelectorAll<HTMLElement>("[role=option]")) o.dataset.b = (o.querySelector("span") ?? o).textContent!.trim();
      }
      // Where the line stands that the cursor is in, and whether the list lies on top of what is under it.
      const chosen = getSelection();
      const node = chosen?.anchorNode;
      const line = node && (node instanceof Element ? node : node.parentElement)?.closest("[contenteditable] > *");
      const r2 = list?.getBoundingClientRect(), l2 = line?.getBoundingClientRect();
      const top = r2 && document.elementFromPoint(r2.x + r2.width / 2, r2.y + r2.height / 2);
      const slash = list && r2 ? `${l2 ? Math.round(r2.top >= l2.bottom - 1 ? r2.top - l2.bottom : l2.top - r2.bottom) : "?"} ${top && list.contains(top) ? "on top" : "covered"}` : "";
      // Not `offsetTop`: iOS 18 names the slide of the page in it, and the places are already counted from the edge that is seen.
      const n = Math.round, v = visualViewport!;
      const where = r2 && l2 ? `the line ${n(l2.top)} to ${n(l2.bottom)}, the list ${n(r2.top)} to ${n(r2.bottom)} (style ${list!.style.top}), what is seen from ${n(v.pageTop - scrollY)} for ${n(v.height)}, the window ${innerHeight}, scrolled ${n(scrollY)}` : "";
      const rich = root.querySelector<HTMLElement>(".ProseMirror");
      if (rich && rich.dataset.b !== "text") rich.dataset.b = "text";
      const box = root.querySelector("textarea");
      // Under the preview the text box stays, hidden by `visibility` (#665). So what can be seen says the mode, not an attribute.
      const boxSeen = isSeen(box);
      // Not the preview's frame, which is there also when nothing is in it: the innermost part of it that holds words.
      const previewSeen = isSeen([...root.querySelectorAll('[role="group"][aria-label="Preview"] *')].filter((e) => e.textContent!.trim()).pop());
      const now = document.activeElement as HTMLElement | null;
      const inText = !!now?.closest("[data-editor-text]");
      const plain = now instanceof HTMLTextAreaElement;
      const next = {
        focus: inText ? "in the text" : address && now === address ? "in the address" : "elsewhere",
        address: address?.value ?? "",
        slash,
        where,
        chosen: inText ? (plain ? now.value.slice(now.selectionStart, now.selectionEnd) : String(getSelection())).trim() : "",
        mode: boxSeen && previewSeen ? "both" : boxSeen ? "markdown" : previewSeen ? "preview" : root.querySelector(".ProseMirror") ? "rich" : "loading",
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
      } else if (box && boxSeen) {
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
  const text = (
    <div ref={editor} className={q.has("narrow") ? "max-w-40" : undefined}>
      <MarkdownEditor aria-label="Description" value={value} onChange={setValue} />
    </div>
  );
  return (
    <main className="grid gap-3 p-4 text-small role-default">
      <h1 className="text-title role-strong">The Markdown editor</h1>
      {line("focus", seen.focus)}
      {line("chosen", seen.chosen)}
      {line("mode", seen.mode)}
      {line("value", JSON.stringify(value))}
      <span hidden data-said="address">{seen.address}</span>
      <span hidden data-said="slash">{seen.slash}</span>
      <span hidden data-said="where">{seen.where}</span>
      {q.get("in") === "dialog" ? (
        <Dialog>
          <DialogTrigger asChild><Button data-b="Write">Write</Button></DialogTrigger>
          <DialogContent aria-describedby={undefined}><DialogTitle>Describe it</DialogTitle>{text}</DialogContent>
        </Dialog>
      ) : text}
      {/* Where the first word is. It takes no touch itself. Placed in the page and not `fixed`: when the keyboard has
          slid the page, iOS says that a fixed box is higher than it is, by the slide, and the touch goes over the word. */}
      {at && <div aria-hidden data-b="word" style={{ position: "absolute", pointerEvents: "none", ...at }} />}
      <div data-empty className="corner-md border border-dashed border-border p-4 text-center role-subtle">The empty place</div>
      <div style={{ height: 420 }} />
    </main>
  );
}
