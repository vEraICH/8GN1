/* The top frame's one row: which places fit in it. The browser does the arithmetic. All places are put into the row, and
   then they leave it from the end, one at a time, for as long as the row is wider than it can show. So it does not matter
   what the places are called, how large the text is, which way it is written, or what else a client has put in the row.
   It never leaves: the place that holds the current page. So that one changes places with the last one that fits. */

/** On a place or a section that can leave the row. */
export const ENTRY = "data-8gn1-shell-entry";
/** On one that has left it, and on what is around places and holds nothing else: a group, or an element of the app's own. */
const OVER = "data-8gn1-shell-over";
const GROUP = "[data-8gn1-shell-nav-group]";
/** On a group's own line and name. */
export const LINE = "data-8gn1-shell-line";

/** A place that is behind "More", and the heading over it in the row. */
export interface Over {
  id: string;
  group: string | null;
}

export const same = (a: readonly Over[], b: readonly Over[]) => a.length === b.length && a.every((one, i) => one.id === b[i]!.id && one.group === b[i]!.group);

const holdsCurrent = (el: Element) => el.matches('[aria-current="page"]') || Boolean(el.querySelector('[aria-current="page"]'));

/** What takes the focus: the place itself, or a section's button. */
const focusable = (entry: HTMLElement) => (entry.matches("a[href], button") ? entry : entry.querySelector<HTMLElement>("[data-8gn1-popover-trigger], a[href], button"));

/** Takes the marks away, so that every place is in the row again. */
export function unfit(row: HTMLElement) {
  for (const el of row.querySelectorAll(`[${OVER}]`)) el.removeAttribute(OVER);
  row.removeAttribute("data-more");
  row.removeAttribute("data-squeezed");
}

/** Puts into the row what fits, and says what does not. */
export function fit(row: HTMLElement): Over[] {
  const page = row.ownerDocument;
  const had = page.activeElement as HTMLElement | null;
  const more = row.querySelector<HTMLElement>("[data-8gn1-shell-more]");
  const wasInMore = Boolean(had && (had === more || had.closest("[data-8gn1-shell-more-panel]"))) && row.contains(had);
  unfit(row);
  const entries = [...row.querySelectorAll<HTMLElement>(`[${ENTRY}]`)];
  const wide = () => row.scrollWidth > row.clientWidth;
  const left: HTMLElement[] = [];
  if (wide()) {
    // "More" takes its room first.
    row.setAttribute("data-more", "");
    const here = entries.find(holdsCurrent);
    for (let i = entries.length - 1; i >= 0 && wide(); i--) {
      const entry = entries[i]!;
      if (entry === here) continue;
      entry.setAttribute(OVER, "");
      left.unshift(entry);
      // What is around it goes too when nothing else is left in it: or its line and its gap would stay in the row. What the
      // app has put there of its own keeps it.
      const gone = (one: Element) => one.hasAttribute(OVER) || one.hasAttribute(LINE);
      for (let box = entry.parentElement!; box !== row && [...box.children].every(gone); box = box.parentElement!) box.setAttribute(OVER, "");
    }
    // Nothing more can leave. Then the product's name and the current place are cut.
    if (wide()) row.setAttribute("data-squeezed", "");
  }
  if (had && row.contains(had)) {
    // What had the focus has left the row, or "More" has gone with all that was in it.
    if (left.some((entry) => entry.contains(had))) more?.focus({ preventScroll: true });
    else if (wasInMore && !left.length && entries.length) focusable(entries[entries.length - 1]!)?.focus({ preventScroll: true });
  }
  return left.map((entry) => {
    const group = entry.closest(GROUP);
    return { id: entry.getAttribute(ENTRY)!, group: group ? (page.getElementById(group.getAttribute("aria-labelledby") ?? "")?.textContent ?? null) : null };
  });
}
