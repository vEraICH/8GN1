import { createRoot } from "react-dom/client";
import { Button } from "../src/components/button/button";
import { Card } from "../src/components/card/card";
import { Density } from "../src/components/density/density";
import { Dialog, DialogBody, DialogContent, DialogTitle } from "../src/components/dialog/dialog";

// Rows of controls that stand close, each on a card, so that an area that sinks under a background is lost. The rows
// stand far enough apart that no area reaches into the next.

const x = <svg viewBox="0 0 16 16" aria-hidden><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" /></svg>;
const Icon = ({ name, off }: { name: string; off?: boolean }) => <Button size="xs" iconOnly aria-label={name} disabled={off}>{x}</Button>;
const Word = ({ name }: { name: string }) => <Button size="sm">{name}</Button>;
const cover = <div role="img" aria-label="the cover" style={{ position: "absolute", inset: 0, background: "rgb(255 255 255 / 0.6)" }} />;
const row = { display: "flex", alignItems: "center", gap: 4, padding: "0 16px" } as const;
const Room = ({ children }: { children: React.ReactNode }) => <Card style={{ position: "relative", margin: "20px 16px", padding: "20px 0" }}>{children}</Card>;

const put = (what: React.ReactNode) => createRoot(document.body.appendChild(document.createElement("div"))).render(what);

export function draw() {
  put(
    <>
      <Room><div style={row}><Icon name="one" /><Icon name="two" /><Icon name="three" /></div></Room>
      <Room><div style={row}><Word name="Undo" /><Word name="Dismiss" /></div></Room>
      <Room><div style={row}><Icon name="before" /><Icon name="off" off /><Icon name="after" /></div></Room>
      {/* A span is no flex row and no block: its areas must be kept in it all the same. */}
      <Room><div style={{ padding: "0 16px" }}><span><Icon name="span one" /> <Icon name="span two" /></span></div></Room>
      {/* Density without `asChild` draws a part with no box of its own (`display: contents`). */}
      <Room><Density value="compact"><Icon name="dense one" /><Icon name="dense two" /></Density></Room>
      <Room><div style={row}><Icon name="keep" /><span style={{ width: 1, height: 16, background: "currentcolor" }} /><Icon name="drop" /><a href="#plan">the plan</a><input aria-label="a note" style={{ width: 80 }} /></div></Room>
      <Room><div style={row}><Icon name="first" /></div></Room>
      {/* A cover over the whole card, and one inside the row itself. */}
      <Room><div style={row}><Word name="Cancel" /><Word name="Save" /></div>{cover}</Room>
      <Room><div style={{ ...row, position: "relative" }}><Word name="Close" /><Word name="Send" />{cover}</div></Room>
    </>,
  );
}

/** Rows where the areas have nothing to be kept in, or nothing to be kept from. */
export function drawMore() {
  put(
    <>
      <Room><div style={row}><Icon name="alone" /></div></Room>
      <Room><div style={{ display: "contents" }}><Icon name="styled one" /><Icon name="styled two" /></div></Room>
      {/* A client's own Tailwind makes this class. Here only the theme's files are read for classes, so it is written out. */}
      <style>{".max-sm\\:contents { display: contents }"}</style>
      <Room><div className="max-sm:contents"><Icon name="class one" /><Icon name="class two" /></div></Room>
      {/* Unseen until something happens, and it lets presses through meanwhile. */}
      <Room><div style={{ ...row, opacity: 0, pointerEvents: "none" }}><Icon name="unseen" /><Icon name="unseen off" off /></div></Room>
      <Room><div style={row}><Button size="sm" variant="secondary" disabled>Later</Button><Word name="Now" /></div></Room>
    </>,
  );
}

/** A form around a `DialogBody`: the dialog's own style gives the form no box. */
export function drawDialog() {
  put(
    <Dialog open>
      <DialogContent>
        <form>
          <DialogTitle>A board</DialogTitle>
          <DialogBody><p>Its cards</p></DialogBody>
          <Word name="Add" />
          <div style={{ height: 40 }} />
          <Word name="Clear" />
        </form>
      </DialogContent>
    </Dialog>,
  );
}
