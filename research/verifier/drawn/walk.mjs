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
  const KEEP = /^(id|class|for|type|role|href|alt|title|tabindex|aria-.*|data-sample-.*)$/;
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
    const tag = e.tagName.toLowerCase();
    const me = nodes.length, called = names.at(-1)?.name ?? tag, here = [...path, called];
    const it = known.get(e);
    nodes.push({ parent, key: key(e), tag, ...(it && { name: it.name, of: it.of }), names, props, box: box(e.getBoundingClientRect()), seen: seen(e), scrolls: ["auto", "scroll"].includes(style.overflowX), path: here.slice(-4).join(" > ") });
    for (const c of e.childNodes) {
      if (c.nodeType === 1) visit(c, me, here);
      else if (c.nodeType === 3 && c.textContent.trim()) {
        const range = document.createRange();
        range.selectNodeContents(c);
        // One line of text is one row of boxes: a new row begins below the middle of the last one.
        let lines = 0, floor = -Infinity;
        for (const r of [...range.getClientRects()].filter((r) => r.width > 0).sort((a, b) => a.top - b.top)) if (r.top + r.height / 2 > floor) { lines++; floor = r.bottom; }
        nodes.push({ parent: me, key: key(c), text: c.textContent.replace(/\s+/g, " "), box: box(range.getBoundingClientRect()), seen: lines > 0 && nodes[me].seen, lines, path: here.slice(-4).join(" > ") });
      }
    }
  };
  visit(document.body, null, []);
  return nodes;
}
