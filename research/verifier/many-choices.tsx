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

// What is not known any more is not known inside a choice either. A chain of 80 states is past the limit; the two
// buttons are never on screen together, and nothing can say so any more. It is a "may be", never certain.
const isOpen = (s: string) => {
  if (s === "s0") return false;
  if (s === "s1") return true;
  if (s === "s2") return false;
  if (s === "s3") return true;
  if (s === "s4") return false;
  if (s === "s5") return true;
  if (s === "s6") return false;
  if (s === "s7") return true;
  if (s === "s8") return false;
  if (s === "s9") return true;
  if (s === "s10") return false;
  if (s === "s11") return true;
  if (s === "s12") return false;
  if (s === "s13") return true;
  if (s === "s14") return false;
  if (s === "s15") return true;
  if (s === "s16") return false;
  if (s === "s17") return true;
  if (s === "s18") return false;
  if (s === "s19") return true;
  if (s === "s20") return false;
  if (s === "s21") return true;
  if (s === "s22") return false;
  if (s === "s23") return true;
  if (s === "s24") return false;
  if (s === "s25") return true;
  if (s === "s26") return false;
  if (s === "s27") return true;
  if (s === "s28") return false;
  if (s === "s29") return true;
  if (s === "s30") return false;
  if (s === "s31") return true;
  if (s === "s32") return false;
  if (s === "s33") return true;
  if (s === "s34") return false;
  if (s === "s35") return true;
  if (s === "s36") return false;
  if (s === "s37") return true;
  if (s === "s38") return false;
  if (s === "s39") return true;
  if (s === "s40") return false;
  if (s === "s41") return true;
  if (s === "s42") return false;
  if (s === "s43") return true;
  if (s === "s44") return false;
  if (s === "s45") return true;
  if (s === "s46") return false;
  if (s === "s47") return true;
  if (s === "s48") return false;
  if (s === "s49") return true;
  if (s === "s50") return false;
  if (s === "s51") return true;
  if (s === "s52") return false;
  if (s === "s53") return true;
  if (s === "s54") return false;
  if (s === "s55") return true;
  if (s === "s56") return false;
  if (s === "s57") return true;
  if (s === "s58") return false;
  if (s === "s59") return true;
  if (s === "s60") return false;
  if (s === "s61") return true;
  if (s === "s62") return false;
  if (s === "s63") return true;
  if (s === "s64") return false;
  if (s === "s65") return true;
  if (s === "s66") return false;
  if (s === "s67") return true;
  if (s === "s68") return false;
  if (s === "s69") return true;
  if (s === "s70") return false;
  if (s === "s71") return true;
  if (s === "s72") return false;
  if (s === "s73") return true;
  if (s === "s74") return false;
  if (s === "s75") return true;
  if (s === "s76") return false;
  if (s === "s77") return true;
  if (s === "s78") return false;
  if (s === "s79") return true;
  return false;
};

export function Bar({ ok, sel, p }: { ok: boolean; sel: boolean; p: { s: string } }) {
  const shut = !isOpen(p.s);
  const on = !shut;
  return (
    <div>
      {(ok ? on : sel) ? <Button>Save</Button> : null}
      {(ok ? shut : !sel) ? <Button>Send</Button> : null} {/* MAYBE one-main-action */}
    </div>
  );
}
