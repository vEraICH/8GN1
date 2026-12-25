// What is counted on one drawn sample. `measure` runs inside the page; it must not use anything from outside itself.
// Claims L1 to L4 are in docs/design/0.2.0-look-harness.md.

/** Text sizes Tailwind's scale gives when the root is 15 pixels, the corner sizes, and the unit of a gap. */
export const SCALE = {
  root: 15,
  text: [0.75, 0.875, 1, 1.125, 1.25, 1.5, 1.875, 2.25, 3].map((r) => r * 15),
  // The theme file defines no corner sizes. The design reference names three, in pixels, and the components
  // write them by hand. Those three are taken as the scale; that they are not theme values is reported apart.
  corner: [4, 6, 8],
  // One spacing step is a quarter of the root; half steps exist (py-0.5). So a gap is on the scale when it is a
  // multiple of an eighth of the root. One pixel is allowed: it is how a hairline offset is written.
  gapUnit: 15 / 8,
};

export function measure(SCALE) {
  const near = (a, b) => Math.abs(a - b) < 0.06;
  const rgba = (c) => {
    const m = /rgba?\(([^)]+)\)/.exec(c);
    if (!m) return null;
    const p = m[1].split(/[ ,/]+/).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const name = (c) => `${Math.round(c.r)},${Math.round(c.g)},${Math.round(c.b)}`;
  const seen = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    let o = 1;
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.display === "none" || s.visibility === "hidden") return false;
      o *= Number(s.opacity);
    }
    return o > 0.05;
  };
  const els = [...document.body.querySelectorAll("*")].filter((e) => !["SCRIPT", "STYLE"].includes(e.tagName) && !e.hasAttribute("data-sample-ready") && e.id !== "root" && seen(e));

  // L1: kinds of text.
  const kinds = new Map();
  const textEls = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const p = n.parentElement;
    if (!n.textContent.trim() || !p || !els.includes(p)) continue;
    const s = getComputedStyle(p);
    const c = rgba(s.color);
    const key = `${parseFloat(s.fontSize)}px / ${s.fontWeight} / ${c ? name(c) : s.color}`;
    kinds.set(key, (kinds.get(key) ?? 0) + 1);
    textEls.add(p);
  }

  // L2: values off the scale.
  const offText = new Set(), offGap = new Set(), offCorner = new Set(), corners = new Set(), textSizes = new Set();
  for (const p of textEls) {
    const f = parseFloat(getComputedStyle(p).fontSize);
    textSizes.add(f);
    if (!SCALE.text.some((t) => near(t, f))) offText.add(f);
  }
  // Side margins are left out: a margin of "auto", used to centre or push a thing aside, is reported by the
  // browser as whatever number of pixels it came to, which is no one's choice of size.
  const gapProps = ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "marginTop", "marginBottom", "rowGap", "columnGap"];
  for (const e of els) {
    const s = getComputedStyle(e);
    for (const prop of gapProps) {
      const v = Math.abs(parseFloat(s[prop]));
      if (!v || Number.isNaN(v) || near(v, 1)) continue;
      const steps = v / SCALE.gapUnit;
      if (!near(steps, Math.round(steps))) offGap.add(Math.round(v * 100) / 100);
    }
    const painted = (rgba(s.backgroundColor)?.a ?? 0) > 0 || parseFloat(s.borderTopWidth) > 0;
    const rad = parseFloat(s.borderTopLeftRadius);
    if (painted && rad > 0) {
      const r = e.getBoundingClientRect();
      const full = rad >= Math.min(r.width, r.height) / 2 - 0.5;
      if (!full) {
        corners.add(rad);
        if (!SCALE.corner.some((t) => near(t, rad))) offCorner.add(rad);
      }
    }
  }

  // L3: colours in use. (The accent's share of the picture is measured from the picture itself, outside.)
  const colours = new Set();
  for (const p of textEls) { const c = rgba(getComputedStyle(p).color); if (c && c.a > 0) colours.add(name(c)); }
  for (const e of els) {
    const s = getComputedStyle(e);
    const bg = rgba(s.backgroundColor);
    if (bg && bg.a > 0) colours.add(name(bg));
    if (parseFloat(s.borderTopWidth) > 0) { const c = rgba(s.borderTopColor); if (c && c.a > 0) colours.add(name(c)); }
  }

  // L4: boxes, and boxes in boxes. A box is an element with a visible line on at least three sides.
  const isBox = (e) => {
    const s = getComputedStyle(e);
    let sides = 0;
    for (const side of ["Top", "Right", "Bottom", "Left"]) {
      const c = rgba(s[`border${side}Color`]);
      if (parseFloat(s[`border${side}Width`]) > 0 && s[`border${side}Style`] !== "none" && c && c.a > 0.05) sides++;
    }
    return sides >= 3;
  };
  const boxes = els.filter(isBox);
  const nested = boxes.filter((b) => { for (let e = b.parentElement; e; e = e.parentElement) if (boxes.includes(e)) return true; return false; });
  const lines = els.filter((e) => { const s = getComputedStyle(e); return !isBox(e) && ["Top", "Right", "Bottom", "Left"].some((side) => parseFloat(s[`border${side}Width`]) > 0 && (rgba(s[`border${side}Color`])?.a ?? 0) > 0.05); }).length;

  // Beside the claims: how much there is to look at, and how well it lines up.
  const leaves = [...textEls, ...els.filter((e) => e.tagName === "svg" || e.tagName === "IMG")];
  const rects = els.map((e) => e.getBoundingClientRect());
  const box = rects.reduce((a, r) => ({ x0: Math.min(a.x0, r.left), y0: Math.min(a.y0, r.top), x1: Math.max(a.x1, r.right), y1: Math.max(a.y1, r.bottom) }), { x0: 1e9, y0: 1e9, x1: 0, y1: 0 });
  const area = Math.max(1, (box.x1 - box.x0) * (box.y1 - box.y0));
  const lefts = new Set(leaves.map((e) => Math.round(e.getBoundingClientRect().left)));
  const pressable = els.filter((e) => e.matches('button, a[href], input, select, textarea, [role="button"], [role="tab"], [role="menuitem"], [role="switch"], [role="checkbox"], [role="textbox"], [tabindex]:not([tabindex="-1"])') && !e.closest("[inert]")).length;

  const list = (set) => [...set].sort((a, b) => a - b);
  return {
    textKinds: kinds.size, textKindList: [...kinds.keys()],
    textSizes: list(textSizes), offText: list(offText), offGap: list(offGap), corners: list(corners), offCorner: list(offCorner),
    colours: colours.size, boxes: boxes.length, nestedBoxes: nested.length, lines,
    pressable, items: leaves.length, itemsPer100k: Math.round((leaves.length / area) * 1e5 * 10) / 10, leftEdges: lefts.size,
    content: { x: Math.max(0, Math.floor(box.x0)), y: Math.max(0, Math.floor(box.y0)), width: Math.ceil(box.x1 - box.x0), height: Math.ceil(box.y1 - box.y0) },
  };
}

/** Runs inside a page: the share of a picture's pixels that are the accent's hue. */
export async function accentShare(dataUrl) {
  const img = new Image();
  img.src = dataUrl;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = img.width; c.height = img.height;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let hit = 0;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] / 255, gr = d[i + 1] / 255, b = d[i + 2] / 255;
    const max = Math.max(r, gr, b), min = Math.min(r, gr, b), l = (max + min) / 2, dl = max - min;
    if (dl < 0.12) continue;
    const s = dl / (1 - Math.abs(2 * l - 1));
    let h = max === r ? ((gr - b) / dl) % 6 : max === gr ? (b - r) / dl + 2 : (r - gr) / dl + 4;
    h = (h * 60 + 360) % 360;
    // The accent is a violet: #6E4FD4 in light, #7C5CE0 in dark, both near 254 degrees.
    if (h >= 240 && h <= 268 && s > 0.3 && l > 0.25 && l < 0.85) hit++;
  }
  return hit / (d.length / 4);
}
