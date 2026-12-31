// Runs inside a drawn page and hands back what is there: elements and text, each with its place and size. It knows no
// component. It reads the names the library wrote (data-8gn1-…), takes each element's name from inside.mjs, and `seenAt`
// tells it where on the page an option can be read that is never written there, such as a label: "selector@attribute" or
// "selector#text".
// It must not use anything from outside itself. `seen` is copied from look/measure.mjs, and changed.
export function walk({ seenAt }) {
  const PREFIX = "data-8gn1-";
  const nodes = [];
  const keys = (window.__keys ??= new WeakMap());
  const key = (n) => { if (!keys.has(n)) keys.set(n, (window.__next = (window.__next ?? 0) + 1)); return keys.get(n); };
  const round = (n) => Math.round(n * 100) / 100;
  const box = (r) => [round(r.left + scrollX), round(r.top + scrollY), round(r.width), round(r.height)];
  const seen = (e) => {
    const r = e.getBoundingClientRect();
    return r.width >= 2 && r.height >= 2 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  };
  const named = (dashed) => dashed.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("");
  const read = (e, how) => {
    const [, selector, kind, attribute] = /^(.*?)([@#])(.*)$/.exec(how);
    const at = selector ? e.querySelector(selector) : e;
    return kind === "@" ? at?.getAttribute(attribute) : at?.textContent?.trim();
  };
  const KEEP = /^(id|class|for|type|role|href|src|alt|title|value|placeholder|tabindex|hidden|inert|popover|data-state|aria-.*|data-sample-.*)$/;
  // What takes a press, and what a person types or chooses in.
  const PRESS = "a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=link], [role=checkbox], [role=radio], [role=switch], [role=tab], [role^=menuitem], [role=option], [role=slider], [role=combobox]";
  const clearOf = (color) => color === "transparent" || /^rgba\(.*,\s*0\)$|\/\s*0\)$/.test(color);
  /** Whether this side of a box is drawn: by its line, or by a shadow that shows there. */
  const drawnSide = (style, side) => {
    const Side = side[0].toUpperCase() + side.slice(1);
    if (parseFloat(style[`border${Side}Width`]) > 0 && style[`border${Side}Style`] !== "none" && !clearOf(style[`border${Side}Color`])) return true;
    return style.boxShadow.split(/,(?![^(]*\))/).some((one) => {
      const color = one.match(/^\s*(\S*\([^)]*\)|[a-z]+)/)?.[1];
      if (one === "none" || !color || clearOf(color)) return false;
      const [x, y, blur = 0, spread = 0] = (one.replace(color, "").match(/-?[\d.]+(e-?\d+)?px/g) ?? []).map(parseFloat);
      // Outside the box a shadow shows on the side it is moved to; inside it, on the side it is moved from.
      const move = { top: -y, right: x, bottom: y, left: -x }[side];
      return blur + spread + (/\binset\b/.test(one) ? -move : move) > 0;
    });
  };
  /** The place that takes a press: the box, a larger area a stylesheet draws around its middle, such as the theme's
      `touch-area`, and a label that stands against it, with the area around the label. */
  const pressArea = (e) => {
    let under = false;
    const around = (of) => {
      const r = of.getBoundingClientRect();
      let [w, h] = [r.width, r.height];
      for (const which of ["::before", "::after"]) {
        const s = getComputedStyle(of, which);
        if (s.content === "none" || !/absolute|fixed/.test(s.position) || s.pointerEvents === "none" || s.display === "none" || s.visibility === "hidden") continue;
        w = Math.max(w, parseFloat(s.width) || 0);
        h = Math.max(h, parseFloat(s.height) || 0);
        if (of === e) under ||= Number(s.zIndex) < 0;
      }
      const left = r.left + (r.width - w) / 2, top = r.top + (r.height - h) / 2;
      return { left, top, width: w, height: h, right: left + w, bottom: top + h };
    };
    const r = e.getBoundingClientRect();
    let area = around(e);
    const worth = (a) => Math.min(a.width, 44) * Math.min(a.height, 44);
    for (const label of e.labels ?? []) {
      const l = around(label);
      if (!l.width || !l.height) continue;
      const apart = Math.max(l.left - r.right, r.left - l.right, l.top - r.bottom, r.top - l.bottom);
      // A label that stands against it makes one place to press. One far off is a place of its own.
      let both = l;
      if (apart <= 16) {
        const left = Math.min(area.left, l.left), top = Math.min(area.top, l.top);
        both = { left, top, width: Math.max(area.left + area.width, l.right) - left, height: Math.max(area.top + area.height, l.bottom) - top };
      }
      if (worth(both) > worth(area)) area = both;
    }
    // `under`: that area lies under what stands beside it, as the theme's does in a row of controls.
    return { area: box(area), ...(under && { under }) };
  };
  /** The lines of a text, and a word that is broken so that one letter of it stands on a line. */
  const linesOf = (rects) => {
    const lines = [];
    for (const r of [...rects].filter((r) => r.width > 0).sort((a, b) => a.top - b.top)) {
      const last = lines.at(-1);
      if (last && r.top + r.height / 2 <= last.bottom) { last.left = Math.min(last.left, r.left); last.right = Math.max(last.right, r.right); }
      else lines.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
    }
    return lines;
  };
  // Letters that are not broken between lines on purpose. Chinese, Japanese and Thai break between their characters.
  const LETTER = /[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{Nd}]/u;
  const broken = (node) => {
    const range = document.createRange();
    for (const word of node.textContent.matchAll(/\S+/g)) {
      if ([...word[0]].length < 2) continue;
      let at = word.index;
      const parts = [];
      let floor = -Infinity;
      for (const char of word[0]) {
        range.setStart(node, at);
        range.setEnd(node, (at += char.length));
        const r = [...range.getClientRects()].find((r) => r.width > 0);
        if (!r) continue;
        if (r.top + r.height / 2 > floor) parts.push(""), (floor = r.bottom);
        else floor = Math.max(floor, r.bottom);
        parts[parts.length - 1] += char;
      }
      // A break after a hyphen is where a word may be broken.
      const one = (part, i) => [...part].filter((c) => LETTER.test(c)).length === 1 && !/[-\u2010\u00ad]$/.test(part) && !/[-\u2010\u00ad]$/.test(parts[i - 1] ?? "");
      if (parts.length > 1 && parts.some(one)) return word[0].slice(0, 40);
    }
  };
  // The names that are worked out in one place: see inside.mjs.
  const known = globalThis.__called();
  const visit = (e, parent, path) => {
    if (["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"].includes(e.tagName) || e.hasAttribute("data-radix-focus-guard")) return;
    const names = [], props = {};
    for (const { name, value } of e.attributes) {
      if (name.startsWith(PREFIX)) names.push({ name: named(name.slice(PREFIX.length)), options: Object.fromEntries(value.split(" ").filter(Boolean).map((w) => w.split("="))) });
      // An open dialog hides the rest of the page from screen readers for as long as it is open. That says nothing about the page.
      else if (name === "aria-hidden" && e.hasAttribute("data-aria-hidden")) continue;
      else if (KEEP.test(name)) props[name] = value;
    }
    for (const n of names) for (const [option, how] of Object.entries(seenAt[n.name] ?? {})) {
      const value = read(e, how);
      if (value != null) n.options[option] = value;
    }
    const style = getComputedStyle(e);
    const contents = style.display === "contents";
    // What the promises ask of an element, written only where it is not the usual.
    const flows = contents || style.display === "inline";
    const over = [style.overflowX, style.overflowY].map((v) => (flows || v === "visible" ? "" : /auto|scroll/.test(v) ? "s" : "c"));
    const moved = style.transform !== "none" || style.translate !== "none" || style.filter !== "none" || /transform|filter|perspective/.test(style.willChange) || /paint|layout|strict|content/.test(style.contain);
    const pos = moved && style.position !== "fixed" && style.position !== "sticky" ? "moved" : style.position === "static" ? "" : style.position;
    // Turned or slanted: its box is then larger than what is drawn in it.
    const turn = style.transform.match(/^matrix(3d)?\((.*)\)$/)?.[2].split(",").map(Number);
    const turned = style.rotate !== "none" || (turn && (Math.abs(turn[1]) > 0.01 || Math.abs(turn[style.transform.startsWith("matrix3d") ? 4 : 2]) > 0.01));
    const fill = !clearOf(style.backgroundColor) || style.backgroundImage !== "none";
    // A line on all four sides: what a person sees as one box, such as a field that holds what was chosen in it.
    const framed = ["Top", "Right", "Bottom", "Left"].every((side) => parseFloat(style[`border${side}Width`]) > 0 && style[`border${side}Style`] !== "none" && !clearOf(style[`border${side}Color`]));
    // Which sides of the box itself are drawn, though it has no fill: a line, or a shadow, which is how a ring is made.
    const edged = ["top", "right", "bottom", "left"].filter((side) => drawnSide(style, side)).map((side) => side[0]).join("");
    const presses = e.matches(PRESS);
    let inner;
    if (e.matches("input, textarea, select")) {
      const r = e.getBoundingClientRect(), px = (side) => (parseFloat(style[`padding${side}`]) || 0) + (parseFloat(style[`border${side}Width`]) || 0);
      inner = box({ left: r.left + px("Left"), top: r.top + px("Top"), width: r.width - px("Left") - px("Right"), height: r.height - px("Top") - px("Bottom") });
    }
    const facts = {
      ...(over.some(Boolean) && { over }),
      ...(pos && { pos }),
      ...(fill && { fill }),
      ...(framed && { framed }),
      ...(edged && { edged }),
      ...(contents && { contents }),
      ...(turned && { turned }),
      // Not drawn and not read out: `display: none`, or `visibility: hidden`.
      ...(!contents && !e.checkVisibility({ visibilityProperty: true }) && { gone: true }),
      ...(style.opacity === "0" && { clear: true }),
      ...(style.pointerEvents === "none" && { off: true }),
      ...((style.textOverflow === "ellipsis" || style.webkitLineClamp !== "none") && { ellipsis: true }),
      ...(e.matches(":disabled") && { disabled: true }),
      ...(presses && pressArea(e)),
      ...(inner && { inner }),
    };
    // The page: the window without its scroll bars, how far what is in it reaches, and what cannot be scrolled.
    if (e === document.body) {
      const root = document.scrollingElement;
      facts.page = [root.clientWidth, root.clientHeight, root.scrollWidth, root.scrollHeight];
      facts.locked = ["overflowX", "overflowY"].map((o) => [document.documentElement, document.body].some((n) => /hidden|clip/.test(getComputedStyle(n)[o])));
    }
    const tag = e.tagName.toLowerCase();
    const me = nodes.length, called = names.at(-1)?.name ?? tag, here = [...path, called];
    const it = known.get(e);
    nodes.push({ parent, key: key(e), tag, ...(it && { name: it.name, of: it.of }), names, props, box: box(e.getBoundingClientRect()), seen: seen(e), scrolls: ["auto", "scroll"].includes(style.overflowX), ...facts, path: here.slice(-4).join(" > ") });
    for (const c of e.childNodes) {
      if (c.nodeType === 1) visit(c, me, here);
      else if (c.nodeType === 3 && c.textContent.trim()) {
        const range = document.createRange();
        range.selectNodeContents(c);
        // One line of text is one row of boxes: a new row begins below the middle of the last one.
        const rows = linesOf(range.getClientRects()), lines = rows.length;
        // What stands in a `display: contents` element is drawn where the element above it is.
        let holder = e;
        while (holder.parentElement && getComputedStyle(holder).display === "contents") holder = holder.parentElement;
        const shown = holder === e ? nodes[me].seen : seen(holder);
        const word = lines > 1 && !style.writingMode.startsWith("vertical") && broken(c);
        const rects = lines > 1 && rows.map((r) => box({ left: r.left, top: r.top, width: r.right - r.left, height: r.bottom - r.top }));
        nodes.push({ parent: me, key: key(c), text: c.textContent.replace(/\s+/g, " "), box: box(range.getBoundingClientRect()), seen: lines > 0 && shown, lines, ...(rects && { rects }), ...(word && { broke: word }), path: here.slice(-4).join(" > ") });
      }
    }
  };
  visit(document.body, null, []);
  return nodes;
}
