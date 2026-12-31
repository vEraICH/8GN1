"use client";

import * as React from "react";

/** The app's phone rule: under Tailwind's `sm`, asked as `sm` asks it, so that code and stylesheet always agree. That is 640
 *  pixels at the browser's usual text size, and more for a person with larger text. */
export const PHONE_QUERY = "(width < 40rem)";

/** `matchMedia` where there is one (not on the server, not in jsdom). */
function media(query: string): MediaQueryList | null {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia(query) : null;
}

/** The pointer in use is a finger. Asked at the moment of an event, never while rendering. */
export const isTouch = (): boolean => media("(pointer: coarse)")?.matches ?? false;

/**
 * True while the media query matches. The server cannot know, so it renders the wide form, and React reads the real width right after
 * hydration (`useSyncExternalStore`): no hydration warning. For a difference CSS can make, use a variant such as `max-sm:` instead.
 */
export function useMedia(query: string): boolean {
  const subscribe = React.useCallback(
    (onChange: () => void) => {
      const m = media(query);
      m?.addEventListener("change", onChange);
      // Chromium answers anew, but sends no `change`, when a person changes the browser's text size under an open page. They
      // do it in another tab or window, so it is asked again when they come back.
      document.addEventListener("visibilitychange", onChange);
      window.addEventListener("focus", onChange);
      return () => {
        m?.removeEventListener("change", onChange);
        document.removeEventListener("visibilitychange", onChange);
        window.removeEventListener("focus", onChange);
      };
    },
    [query],
  );
  return React.useSyncExternalStore(subscribe, () => media(query)?.matches ?? false, () => false);
}

/** Is the window as narrow as a phone at this moment? For an event, never while rendering. */
export const isPhone = (): boolean => media(PHONE_QUERY)?.matches ?? false;

/** True at phone width. */
export const usePhone = (): boolean => useMedia(PHONE_QUERY);
