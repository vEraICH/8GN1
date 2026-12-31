import * as React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { Breadcrumb, Breadcrumbs } from "../src/components/breadcrumbs/breadcrumbs";
import { Density } from "../src/components/density/density";
import { Shell, ShellBar, ShellMain, ShellNav, ShellNavItem } from "../src/components/shell/shell";
import { TooltipProvider } from "../src/components/tooltip/tooltip";

// The page of shell-scroll.spec.ts: a shell whose page has nothing to press in it, only words to be read.
export interface Page {
  /** The frame; without a navigation when "none". */
  nav?: "side" | "top" | "none";
  /** Lines of text in the page. */
  lines?: number;
  /** A box this wide in the page. */
  wide?: number;
  /** The lines lie in a box as high as the page, so that they run out of it without making it any higher. */
  full?: boolean;
  /** A picture at this address, in place of the lines. */
  picture?: string;
  /** One paragraph in a box as high as the page, in place of the lines. */
  text?: string;
  /** An empty box in the page, that a stylesheet of the test's own gives a height. `in-density`: inside a `Density`. */
  box?: boolean | "in-density";
  /** The whole shell is not drawn, as in a closed tab. */
  hidden?: boolean;
  /** A box in a box as high as the page, this high. It takes a while to grow. */
  grown?: number;
  /** A box in a box as high as the page, that comes up from far below. */
  rises?: boolean;
  /** A part that fills the page and scrolls inside itself, as a map or a board does, with the lines in it. */
  fills?: boolean;
  barClass?: string;
  mainClass?: string;
  tabIndex?: number;
}

/** The page changes when the window hears `shell-page`, with what is new. */
function Drawn({ first }: { first: Page }) {
  const [now, setNow] = React.useState(first);
  React.useEffect(() => {
    const hear = (event: Event) => setNow((was) => ({ ...was, ...(event as CustomEvent<Page>).detail }));
    window.addEventListener("shell-page", hear);
    return () => window.removeEventListener("shell-page", hear);
  }, []);
  const { nav = "side", lines = 80, wide, full, picture, text, box, grown, rises, hidden, fills, barClass, mainClass, tabIndex } = now;
  const words = Array.from({ length: lines }, (_, i) => <p key={i}>Line {i + 1} about the berth plan, long enough to be read.</p>);
  return (
    <TooltipProvider>
      <div style={{ display: hidden ? "none" : "contents" }}>
      <Shell nav={nav === "top" ? "top" : "side"}>
        {nav === "none" ? null : (
          <ShellNav label="Main">
            <ShellNavItem href="#tasks">Tasks</ShellNavItem>
            <ShellNavItem href="#boats">Boats</ShellNavItem>
            <ShellNavItem href="#crew">Crew</ShellNavItem>
          </ShellNav>
        )}
        <ShellBar className={barClass}>
          <Breadcrumbs>
            <Breadcrumb current>Berth plan</Breadcrumb>
          </Breadcrumbs>
        </ShellBar>
        <ShellMain className={mainClass} {...(tabIndex !== undefined && { tabIndex })}>
          {wide ? <div style={{ width: wide, height: 20 }} /> : null}
          {box === "in-density" ? (
            <Density value="compact">
              <div data-box="" />
            </Density>
          ) : box ? (
            <div data-box="" />
          ) : null}
          {grown !== undefined ? (
            <div className="h-full">
              <div style={{ height: grown, transition: "height 200ms" }} />
            </div>
          ) : null}
          {rises ? (
            <div className="h-full">
              <style>{"@keyframes rise { from { transform: translateY(3000px) } }"}</style>
              <div style={{ height: 20, animation: "rise 400ms linear" }} />
            </div>
          ) : null}
          {picture ? (
            <div className="h-full">
              <img src={picture} alt="The berth" />
            </div>
          ) : text !== undefined ? (
            <div className="h-full">
              <p>{text}</p>
            </div>
          ) : fills ? (
            <div data-fills="" className="absolute inset-0 overflow-auto">
              {words}
            </div>
          ) : full ? (
            <div className="h-full">{words}</div>
          ) : (
            words
          )}
        </ShellMain>
      </Shell>
      </div>
    </TooltipProvider>
  );
}

/** With `server`, the page is drawn as a server draws it first, and then taken over. */
export function draw(first: Page, server?: boolean) {
  const at = document.body.appendChild(document.createElement("div"));
  const all = (
    <React.StrictMode>
      <Drawn first={first} />
    </React.StrictMode>
  );
  if (!server) return createRoot(at).render(all);
  at.innerHTML = renderToString(all);
  hydrateRoot(at, all);
}
