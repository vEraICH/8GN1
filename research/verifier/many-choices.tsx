// A choice made on a choice made on a choice, as a function that works out where a panel goes makes them. What holds in
// each branch once doubled at every step, and a file like this took all the memory there is (issue #436). It must be
// read in a moment, and the screen under it must still be judged: one fault is planted.
import * as React from "react";
import { Button } from "@8gn1/ui";

type Side = "top" | "bottom" | "left" | "right";
const OTHER = { top: "bottom", bottom: "top", left: "right", right: "left" } as const;

function place(box: DOMRect, asked: Side, align: "start" | "center" | "end", gap: number, clear: boolean, kept?: Side) {
  const room = { top: box.top - gap, bottom: 800 - box.bottom - gap, left: box.left - gap, right: 400 - box.right - gap };
  let side = (clear && kept) || asked;
  if (clear && room.left < 0 && room.right < 0 && (side === "left" || side === "right")) side = "bottom";
  const to = room[side] < 0 && room[OTHER[side]] > room[side] ? OTHER[side] : side;
  const upright = to === "top" || to === "bottom";
  const swap = upright && align !== "center" && box.width > 0;
  const at = swap ? (align === "start" ? "end" : "start") : align;
  const along = (start: number, end: number, size: number, from: number, screen: number) =>
    Math.max(from, Math.min(at === "start" ? start : at === "end" ? end - size : (start + end - size) / 2, from + screen - size));
  const x = upright ? along(box.left, box.right, 10, 0, 400) : to === "left" ? box.left - gap - 10 : box.right + gap;
  const y = upright ? (to === "top" ? box.top - gap - 10 : box.bottom + gap) : along(box.top, box.bottom, 10, 0, 800);
  const from = upright ? { x: (box.left + box.right) / 2 - x, y: to === "top" ? 10 : 0 } : { x: to === "left" ? 10 : 0, y: (box.top + box.bottom) / 2 - y };
  const origin = upright ? `${from.x}px ${to === "top" ? "100%" : "0%"}` : `${to === "left" ? "100%" : "0%"} ${from.y}px`;
  return { x, y, from, origin, to };
}

export function Placed({ box, side, clear }: { box: DOMRect; side: Side; clear: boolean }) {
  const put = place(box, side, "start", 4, clear);
  const again = place(box, put.to, put.x > put.y ? "end" : "center", put.from.x > 1 ? 4 : 8, clear, put.to);
  return (
    <div style={{ left: again.x, top: again.y, transformOrigin: again.origin }}>
      <Button>Save</Button>
      <Button>Send</Button> {/* FAULT one-main-action */}
    </div>
  );
}

// What is not known any more is not known inside a choice either: these two are never on screen together, and
// past the limit nothing says so. It is a "may be", never certain.
export function OneOrTheOther({ box, side, clear, flag }: { box: DOMRect; side: Side; clear: boolean; flag: boolean }) {
  const put = place(box, side, "start", 4, clear);
  const again = place(box, put.to, put.x > put.y ? "end" : "center", put.from.x > 1 ? 4 : 8, clear, put.to);
  const far = again.x > 100 || flag;
  return (
    <div>
      {far && <Button>Save</Button>}
      {!far && <Button>Send</Button>} {/* MAYBE one-main-action */}
    </div>
  );
}
