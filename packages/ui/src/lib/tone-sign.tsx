import * as React from "react";

/* One drawing for each tone, so the meaning does not rest on the colour alone. `Banner` and `Toast` both draw from here,
   so that the two cannot differ. Good news and news with no judgment are in a circle, a warning in a triangle, a danger
   in an octagon. */
const circle = <circle cx="12" cy="12" r="9" />;
const bang = <path d="M12 7.5v5.5M12 16.2v.1" />;
const DRAWINGS = {
  info: <>{circle}<path d="M12 11v5.5M12 7.8v.1" /></>,
  success: <>{circle}<path d="m8.5 12 2.5 2.5 4.5-5" /></>,
  warning: <><path d="M12 4 3 19.5h18z" /><path d="M12 10v4.5M12 17.2v.1" /></>,
  danger: <><path d="M8.27 3h7.46L21 8.27v7.46L15.73 21H8.27L3 15.73V8.27z" />{bang}</>,
};

export const ToneSign = ({ of, ...props }: React.SVGProps<SVGSVGElement> & { of: keyof typeof DRAWINGS }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    {DRAWINGS[of]}
  </svg>
);
