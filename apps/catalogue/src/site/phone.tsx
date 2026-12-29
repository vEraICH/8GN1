// A sample at phone width, in a phone. The sample is in a page of its own, 390 pixels wide, so that it is drawn as a
// phone draws it. That page tells how tall its sample is (see Frame in shared.tsx), and the phone rises from the edge
// of its stage just as far as the sample needs. When something opens in it, such as a dialog, the whole phone comes up.
import * as React from "react";
import { FRAME, type FrameSays } from "./shared";

export function Phone({ title, src }: { title: string; src: string }) {
  const frame = React.useRef<HTMLIFrameElement>(null);
  const stage = React.useRef<HTMLDivElement>(null);
  const [whole, setWhole] = React.useState(false);
  React.useEffect(() => {
    const hear = (e: MessageEvent<FrameSays>) => {
      if (e.source !== frame.current?.contentWindow || e.data?.from !== FRAME) return;
      const { height, open } = e.data;
      stage.current?.style.setProperty("--x-tall", `${Math.round(height)}px`);
      // A sample taller than the screen needs the whole phone too. Once up, it stays.
      if (open || height > TALLEST) setWhole(true);
    };
    addEventListener("message", hear);
    return () => removeEventListener("message", hear);
  }, []);
  return (
    <div ref={stage} className="x-phone-stage" data-whole={whole || undefined}>
      <p>390 pixels wide</p>
      <div className="x-phone">
        <div className="x-phone-bar" aria-hidden="true">
          <b>9:41</b>
          <i />
          <svg viewBox="0 0 66 14" fill="currentColor">
            <rect x="0" y="8" width="3" height="4.5" rx="1" />
            <rect x="4.8" y="5.8" width="3" height="6.7" rx="1" />
            <rect x="9.6" y="3.4" width="3" height="9.1" rx="1" />
            <rect x="14.4" y="1" width="3" height="11.5" rx="1" />
            <path d="M31 3.2c2.6 0 5 1 6.8 2.7l1.2-1.3A11.6 11.6 0 0 0 31 1.4a11.6 11.6 0 0 0-8 3.2l1.2 1.3A9.8 9.8 0 0 1 31 3.2zm0 3.8c1.6 0 3 .6 4.1 1.6l1.3-1.3A7.8 7.8 0 0 0 31 5.2c-2.1 0-4 .8-5.4 2.1l1.3 1.3A6 6 0 0 1 31 7zm0 3.6c-.8 0-1.5.3-2 .8l2 2 2-2c-.5-.5-1.2-.8-2-.8z" transform="translate(0 -.6)" />
            <rect x="44.6" y="1.6" width="18" height="10.3" rx="3" fill="none" stroke="currentColor" strokeWidth="1.1" opacity="0.45" />
            <rect x="46.3" y="3.3" width="14.6" height="6.9" rx="1.6" />
            <path d="M63.8 5v3.6c.8-.3 1.3-1 1.3-1.8s-.5-1.5-1.3-1.8z" opacity="0.5" />
          </svg>
        </div>
        <iframe ref={frame} title={title} src={src} loading="lazy" />
      </div>
    </div>
  );
}

/** The height of the page inside the whole phone, in pixels. The same as in site.css. */
const TALLEST = 620;
