import type { Edit } from "./markdown-editor.logic";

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
  // The part that is written over takes in the chosen words, so that Undo, which chooses what was written over, gives
  // the choice back or more than it. It does not cut a sign of two halves, such as an emoji, in two.
  let from = Math.min(head, box.selectionStart);
  let to = Math.max(old.length - tail, box.selectionEnd);
  if (/[\uDC00-\uDFFF]/.test(old.charAt(from))) from--;
  if (/[\uDC00-\uDFFF]/.test(old.charAt(to))) to++;
  const written = next.slice(from, next.length - (old.length - to));

  // The browser would cut what it types to `maxLength`, and a tool may write more than that. It did before, too.
  const limit = box.getAttribute("maxlength");
  box.removeAttribute("maxlength");
  box.setSelectionRange(from, to);
  if (written === "") doc.execCommand("delete");
  else doc.execCommand("insertText", false, written);
  if (limit !== null) box.setAttribute("maxlength", limit);
  return box.value === next;
}
