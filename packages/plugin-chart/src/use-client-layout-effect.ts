import * as React from "react";

/** `useLayoutEffect` in the browser. A server runs no effects, and React 18 warns there about a layout
 *  effect, so without a DOM this is `useEffect`, which the server also skips, in silence. */
export const useClientLayoutEffect: typeof React.useEffect = typeof document === "undefined" ? React.useEffect : React.useLayoutEffect;
