// The page checks itself, for a browser that no script can press: Safari on this Mac. Never on a phone: it is too much for one.
// It opens both popovers in frames, with the same presses, and compares them. A press made by a page is not a finger:
// Escape and a real tap outside are left to the person.
type Kind = "today" | "trial" | "trial, placed by us";
const KINDS: Record<Kind, string> = { today: "of=today", trial: "of=native", "trial, placed by us": "of=native&noAnchor" };
const PLACES = ["top", "middle", "bottom"].flatMap((v) => ["left", "center", "right"].map((h) => `${v}-${h}`));
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function frame(w: number, h: number) {
  const f = document.createElement("iframe");
  Object.assign(f.style, { position: "fixed", left: "0", top: "0", width: `${w}px`, height: `${h}px`, opacity: "0.02", pointerEvents: "none", border: "0" });
  document.body.append(f);
  return {
    async go(query: string) {
      f.src = `./?${query}`;
      await new Promise((r) => f.addEventListener("load", r, { once: true }));
      while (!f.contentDocument!.querySelector("[aria-haspopup]")) await wait(20);
      await f.contentDocument!.fonts.ready;
      return f.contentDocument!;
    },
    end: () => f.remove(),
  };
}
const button = (d: Document, name: string) => [...d.querySelectorAll("button")].find((b) => b.textContent === name);
const panel = (d: Document) => d.querySelector<HTMLElement>("[data-panel]");
const opened = (d: Document) => { const p = panel(d); return p?.dataset.state === "open" && p.getBoundingClientRect().width > 0; };
const focus = (d: Document) => { const e = d.activeElement; return !e || e === d.body ? "the page" : e.closest("label")?.textContent?.trim() || e.textContent?.trim() || e.tagName; };

export async function check(): Promise<string[]> {
  const out: string[] = [], kinds = (Object.keys(KINDS) as Kind[]).filter((k) => k !== "trial, placed by us" || CSS.supports("position-area: bottom"));
  const spots: Record<string, Partial<Record<Kind, DOMRect & { inside: boolean }>>> = {};
  await Promise.all(([[1280, 800], [390, 844]] as [number, number][]).flatMap(([w, h]) => kinds.map(async (kind) => {
    const f = await frame(w, h);
    for (const align of ["start", "center", "end", "start&wide"]) for (const at of PLACES) {
      const d = await f.go(`${KINDS[kind]}&at=${at}&align=${align}`);
      button(d, "Filters")?.click();
      await wait(250);
      let r = panel(d)!.getBoundingClientRect(), last;
      for (let i = 0; i < 10 && (!last || last.y !== r.y || last.x !== r.x); i++) { last = r; await wait(60); r = panel(d)!.getBoundingClientRect(); } // until it stands still
      const root = d.documentElement;
      (spots[`${w === 390 ? "phone" : "desk"} ${at} ${align}`] ??= {})[kind] = Object.assign(r, { inside: r.height > 100 && r.left > -1 && r.top > -1 && r.right < root.clientWidth + 1 && r.bottom < root.clientHeight + 1 });
    }
    f.end();
  })));
  for (const kind of kinds.slice(1)) {
    const all = Object.entries(spots), off = all.filter(([, s]) => !s[kind]!.inside), moved = all.filter(([, s]) => Math.abs(s[kind]!.x - s.today!.x) > 1 || Math.abs(s[kind]!.y - s.today!.y) > 1);
    out.push(`${kind}: ${all.length} places, ${off.length} off the screen or empty, ${moved.length} not where today's stands`);
    if (moved.length) out.push(`  ${moved.map(([n, s]) => `${n} (${Math.round(s[kind]!.x - s.today!.x)},${Math.round(s[kind]!.y - s.today!.y)})`).join("; ")}`);
  }
  for (const kind of kinds) {
    const f = await frame(390, 600);
    let d = await f.go(KINDS[kind]);
    button(d, "Filters")?.click(); await wait(20);
    const first = opened(d); await wait(230);
    const a = `${first && !opened(d) ? "opens and CLOSES AGAIN" : opened(d) ? "opens" : "DOES NOT OPEN"}, focus on ${focus(d)}`;
    button(d, "Apply")?.click(); await wait(250);
    const b = `Apply: ${opened(d) ? "STAYS OPEN" : "closes"}, focus on ${focus(d)}`;
    d = await f.go(`${KINDS[kind]}&case=controlled`);
    button(d, "From outside")?.click(); await wait(250);
    out.push(`${kind}: ${a}; ${b}; opened by its owner: ${opened(d) ? "yes" : "NO"}`);
    f.end();
  }
  return [`popover ${"popover" in HTMLElement.prototype ? "yes" : "NO"}, anchor positioning ${CSS.supports("position-area: bottom") ? "yes" : "NO"}`, ...out, `window in front: ${document.hasFocus() ? "yes" : "no"}`, navigator.userAgent];
}
