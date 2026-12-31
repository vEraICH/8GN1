import type { Edit } from "./markdown-editor.logic";

/** From so many lines on, `insertText` is slow: over 1,000 lines a tool took 8 seconds in WebKit, 17 with Thai (#528). */
const MANY = 50;

/**
 * Writes many lines as one piece of text with `insertHTML`, which WebKit and Chromium take in one step and many times
 * faster. Only where that is exact: whole lines, because Chromium writes anew a group of letters that is cut inside, as
 * Thai can be; and no text that begins or ends with a line break, or holds a space that does not break, which both change.
 * Firefox takes no `insertHTML` in a text box, and is fast as it is. `false` when nothing was written: nobody hears of a
 * text that was taken back, so an app does not save it.
 */
function writeLines(box: HTMLTextAreaElement, next: string, from: number, to: number): boolean {
  const doc = box.ownerDocument;
  const old = box.value;
  const start = from === 0 ? 0 : old.lastIndexOf("\n", from - 1) + 1;
  const found = old.indexOf("\n", to);
  const end = found < 0 ? old.length : found;
  const lines = next.slice(start, next.length - (old.length - end));
  if (/^\n|\n$|\u00a0/.test(lines)) return false;
  const page = doc.defaultView!;
  const quiet = (event: Event) => {
    if (box.value !== next) event.stopImmediatePropagation();
  };
  page.addEventListener("input", quiet, true);
  try {
    box.setSelectionRange(start, end);
    if (!doc.execCommand("insertHTML", false, lines.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"))) return false;
    if (box.value === next) return true;
    // A browser that did not take it exactly: it is taken back, and written as before. Where it wrote nothing, Undo would
    // take back what the person did last.
    if (box.value !== old) doc.execCommand("undo");
  } catch {
    // A page that asks for Trusted Types takes no text here, and throws.
  } finally {
    page.removeEventListener("input", quiet, true);
  }
  return false;
}

/**
 * Writes an edit of a tool (or of a paste) into the text box the way typing writes. A text that is only set from outside
 * is not in the browser's own history: Undo could not take the tool back, and the words it took away were gone.
 *
 * `true` when the box now holds the new text. It has then fired its own `input` event, so `onChange` has been called.
 * `false` when nothing was written: the box does not have the focus, there is nothing to change, or there is no browser
 * that can (`execCommand` is old and marked as such, but no other call writes into a box and keeps its history). The
 * caller then sets the text itself.
 */
export function writeAsTyped(box: HTMLTextAreaElement, edit: Edit): boolean {
  const doc = box.ownerDocument;
  const old = box.value;
  const next = edit.value;
  const focused = (box.getRootNode() as Document | ShadowRoot).activeElement; // also in a shadow root
  if (old === next || focused !== box || typeof doc.execCommand !== "function") return false;

  let head = 0;
  while (head < old.length && head < next.length && old[head] === next[head]) head++;
  let tail = 0;
  while (tail < old.length - head && tail < next.length - head && old[old.length - 1 - tail] === next[next.length - 1 - tail]) tail++;
  // Only what differs is written over: Chromium's Redo forgets a line when the last line break of the text was part of it.
  // A sign of two halves, such as an emoji, is not cut in two.
  let from = head;
  let to = old.length - tail;
  if (/[\uDC00-\uDFFF]/.test(old.charAt(from))) from--;
  if (/[\uDC00-\uDFFF]/.test(old.charAt(to))) to++;
  const written = next.slice(from, next.length - (old.length - to));

  // The browser would cut what it types to `maxLength`, and a tool may write more than that. It did before, too.
  const limit = box.getAttribute("maxlength");
  box.removeAttribute("maxlength");
  if (written.split("\n").length <= MANY || !writeLines(box, next, from, to)) {
    box.setSelectionRange(from, to);
    if (written === "") doc.execCommand("delete");
    else doc.execCommand("insertText", false, written);
  }
  if (limit !== null) box.setAttribute("maxlength", limit);
  return box.value === next;
}
