// A link that leaves the site, and the mark it carries. The mark is a real picture in the page and not a mask on the
// link's background: Safari on iPhone painted the part of that background that the mask does not cover.
import * as React from "react";

/** The box and arrow after the words. The space before it cannot break, so the picture never starts a line alone. */
export const AwayMark = () => (
  <span className="x-away">
    {"\u00a0"}
    <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="(another site)">
      <path d="M5 2.6H3.4A1.4 1.4 0 0 0 2 4v4.6A1.4 1.4 0 0 0 3.4 10H8a1.4 1.4 0 0 0 1.4-1.4V7M7.2 1.6h3.2v3.2M10.2 1.8 5.8 6.2" />
    </svg>
  </span>
);

/** Use it in place of `a` for every address that is not ours, or put the mark in the `a` when it has a class. Words in Markdown get the mark in colour-build.ts. */
export function Away({ children, ...rest }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return (
    <a {...rest}>
      {children}
      <AwayMark />
    </a>
  );
}
