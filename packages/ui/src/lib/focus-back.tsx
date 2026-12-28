import * as React from "react";

/** What had the focus just before a window came. It draws nothing. */
function Before({ had }: { had: React.RefObject<Element | null> }) {
  // Earlier than a field in the window that takes the focus by `autoFocus`.
  React.useInsertionEffect(() => {
    had.current = document.activeElement;
  }, [had]);
  return null;
}

/**
 * Gives the focus back when a window on Radix's Dialog closes. Radix gives it to the window's own trigger, and a window that
 * is opened with `open` has none: then nothing had the focus, and the keys began again at the top of the page.
 *
 * It only helps when nothing has the focus after everybody else had their turn: the client, who may move it or prevent the
 * event, and Radix with its trigger. When the element is gone, the focus stays where the browser leaves it.
 */
export function useFocusBack(onCloseAutoFocus?: (event: Event) => void) {
  const had = React.useRef<Element | null>(null);
  return {
    /** For the overlay. A window without one leaves the page alive, and its focus is not ours. */
    before: <Before had={had} />,
    onCloseAutoFocus: (event: Event) => {
      onCloseAutoFocus?.(event);
      if (event.defaultPrevented) return;
      // Radix's turn is next, in the same moment.
      queueMicrotask(() => {
        const lost = !document.activeElement || document.activeElement === document.body;
        if (lost && had.current instanceof HTMLElement) had.current.focus();
      });
    },
  };
}
