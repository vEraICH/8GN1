// A table that is wider than its place scrolls sideways. A touch screen shows no scroll bar, so its right edge fades out
// for as long as there is more to see. The fade is in site.css.
import * as React from "react";

/** Marks the place of every table inside `root` with `data-more` while something is hidden at its right. */
export function useMore(root: React.RefObject<HTMLElement | null>) {
  React.useEffect(() => {
    const box = root.current;
    if (!box || typeof ResizeObserver === "undefined") return;
    const look = () => {
      for (const table of box.querySelectorAll("table")) {
        const place = table.parentElement!;
        place.toggleAttribute("data-more", place.scrollWidth - place.clientWidth - place.scrollLeft > 4);
      }
    };
    look();
    // A scroll does not rise from what scrolls, so it is caught on its way down.
    box.addEventListener("scroll", look, { capture: true, passive: true });
    const size = new ResizeObserver(look);
    size.observe(box);
    // A list that is filtered can lose its table and get it back.
    const drawn = new MutationObserver(look);
    drawn.observe(box, { childList: true, subtree: true });
    return () => {
      box.removeEventListener("scroll", look, { capture: true });
      size.disconnect();
      drawn.disconnect();
    };
  }, [root]);
}
