import * as React from "react";

/** A copy of the helper inside `@8gn1/ui`, which does not export it: a plug-in imports only what everyone can.
 *  `useLayoutEffect` in the browser. A server runs no effects, and React 18 warns there about a layout
 *  effect, so without a DOM this is `useEffect`, which the server also skips, in silence. */
export const useClientLayoutEffect: typeof React.useEffect = typeof document === "undefined" ? React.useEffect : React.useLayoutEffect;
