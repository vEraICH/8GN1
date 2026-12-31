// What is put into a drawn page before any of its own code runs: the names of its elements, and a count of what changes in
// its tree. Each function is sent into the page whole, so it must not use anything from outside itself.

/** What an opener is. A sample's own mark, what the page says, or the name of one of our triggers. */
export const OPENS = "[aria-haspopup], [aria-expanded], [aria-controls], [role=tab], summary, [data-sample-trigger]";

/**
 * `window.__called()`: for each element that has a name, its role, its words and its number among all with the same role and
 * words, shown or not. This is how an element is known across cameras, and the only place where that is worked out.
 */
export function nameThings(opens) {
  // A tooltip and a hover card open by pointing. Where a sample does not mark one, its trigger is not an opener.
  const NAMED = /^data-8gn1-(?!tooltip-|hover-card-)[a-z-]*-trigger$/;
  const opener = (e) => e.matches(opens) || [...e.attributes].some((a) => NAMED.test(a.name));
  const BY_TAG = { article: "article", aside: "complementary", button: "button", caption: "caption", dialog: "dialog", fieldset: "group", figure: "figure", footer: "contentinfo", form: "form", h1: "heading", h2: "heading", h3: "heading", h4: "heading", h5: "heading", h6: "heading", header: "banner", hr: "separator", li: "listitem", main: "main", menu: "list", meter: "meter", nav: "navigation", ol: "list", option: "option", output: "status", progress: "progressbar", summary: "summary", table: "table", tbody: "rowgroup", td: "cell", textarea: "textbox", tfoot: "rowgroup", thead: "rowgroup", tr: "row", ul: "list" };
  const BY_TYPE = { button: "button", checkbox: "checkbox", hidden: "", image: "button", number: "spinbutton", radio: "radio", range: "slider", reset: "button", search: "searchbox", submit: "button" };
  // What holds other things is not named by all that is in it: only by a label of its own.
  const HOLDS = new Set(["alert", "alertdialog", "article", "banner", "complementary", "contentinfo", "dialog", "figure", "form", "grid", "group", "list", "listbox", "log", "main", "menu", "menubar", "navigation", "radiogroup", "region", "row", "rowgroup", "status", "table", "tablist", "tabpanel", "toolbar", "tree", "treegrid"]);
  const TABLES = "table, [role=table], [role=grid], [role=treegrid]";
  const CELLS = ["cell", "gridcell", "columnheader", "rowheader"];
  const short = (text) => (text ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
  const labelledBy = (e) => (e.getAttribute("aria-labelledby") ?? "").split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? "").join(" ");
  const roleOf = (e) => {
    const said = e.getAttribute("role")?.trim().split(/\s+/)[0];
    if (said) return said === "none" || said === "presentation" ? "" : said;
    const tag = e.tagName.toLowerCase();
    if (tag === "a") return e.hasAttribute("href") ? "link" : "";
    if (tag === "img") return e.getAttribute("alt") === "" ? "" : "img";
    if (tag === "input") return BY_TYPE[e.type] ?? (e.list ? "combobox" : "textbox");
    if (tag === "select") return e.multiple || e.size > 1 ? "listbox" : "combobox";
    if (tag === "section") return e.getAttribute("aria-label") || e.getAttribute("aria-labelledby") ? "region" : "";
    if (tag === "th") return e.getAttribute("scope") === "row" || (!e.closest("thead") && e.parentElement.querySelector(":scope > td")) ? "rowheader" : "columnheader";
    return BY_TAG[tag] ?? "";
  };
  const quoted = (words, nth) => `"${words}"${nth > 1 ? ` #${nth}` : ""}`;

  window.__called = () => {
    const known = new Map(), count = new Map();
    for (const e of document.body.querySelectorAll("*")) {
      const opens_ = opener(e);
      const role = roleOf(e) || (opens_ || e.matches("label, [tabindex], [contenteditable]:not([contenteditable=false])") ? "generic" : "");
      if (!role) continue;
      const words = HOLDS.has(role) && !opens_
        ? short(e.getAttribute("aria-label")) || short(labelledBy(e)) || short(e.querySelector(":scope > caption, :scope > legend")?.textContent)
        : short(e.getAttribute("aria-label") || e.labels?.[0]?.textContent || e.textContent || e.getAttribute("placeholder") || e.value || e.getAttribute("alt"));
      const nth = (count.get(`${role} ${words}`) ?? 0) + 1;
      count.set(`${role} ${words}`, nth);
      known.set(e, { role, words, nth, name: `${role} ${quoted(words, nth)}`, opens: opens_ });
    }
    for (const info of known.values()) info.of = [count.get(`${info.role} ${info.words}`)];

    // A table's cell is named by its table, its column's head and the number of its row, not by its words.
    for (const [table, its] of known) {
      if (!table.matches(TABLES)) continue;
      // For how many more rows a cell from above still stands in each column. It ends with its part of the table.
      let down = [], part;
      const rows = [...table.querySelectorAll("tr, [role=row]")].filter((r) => r.closest(TABLES) === table).map((row) => {
        if (row.parentElement !== part) (part = row.parentElement), (down = []);
        const held = down.map((n) => n > 0);
        down = down.map((n) => Math.max(0, n - 1));
        let column = 0;
        const cells = [...row.children].filter((c) => CELLS.includes(known.get(c)?.role)).map((e) => {
          while (held[column]) column++;
          const at = column, wide = Number(e.getAttribute("aria-colspan") ?? e.colSpan ?? 1) || 1;
          // 0 stands for all the rows that are left.
          const tall = Number(e.getAttribute("aria-rowspan") ?? e.rowSpan ?? 1);
          column += wide;
          for (let i = at; i < column; i++) down[i] = tall === 0 ? Infinity : tall - 1;
          return { e, at, wide };
        });
        return { cells, head: !!row.closest("thead") || (cells.length > 0 && cells.every((c) => known.get(c.e).role === "columnheader")) };
      });
      // The words over each column. Of two rows of heads, the lower one counts.
      const heads = [];
      for (const row of rows.filter((r) => r.head)) for (const c of row.cells) for (let i = 0; i < c.wide; i++) heads[c.at + i] = known.get(c.e).words;
      const columns = Math.max(0, ...rows.flatMap((r) => r.cells.map((c) => c.at + c.wide)));
      const same = new Map(), column = [];
      for (let i = 0; i < columns; i++) {
        const words = heads[i] ?? "", nth = (same.get(words) ?? 0) + 1;
        same.set(words, nth);
        column.push({ words, nth });
      }
      const data = rows.filter((r) => !r.head).length;
      let number = 0, head = 0;
      for (const row of rows) {
        const which = row.head ? `head row${++head > 1 ? ` ${head}` : ""}` : `row ${++number}`;
        for (const { e, at } of row.cells) {
          const info = known.get(e), { words, nth } = column[at];
          info.name = `${info.role} of ${its.name}, column ${quoted(words, nth)}, ${which}`;
          // Tables of that name, rows of data in this one, columns under those words.
          info.of = [its.of[0], data, same.get(words)];
        }
      }
    }
    return known;
  };
}

/** What changes for ever says so with one of these roles, as a screen reader needs it to. */
export const LIVE_ROLES = ["timer", "log", "marquee", "progressbar"];

/**
 * `window.__tree`: how often the tree has changed since it was last asked. What is written inside `quietly`, which is the
 * walk's own writing of the components' names, is not counted. Nor is writing what was there already: the browser tells of
 * that too, and nothing has changed by it.
 */
export function countChanges(live) {
  let count = 0;
  // The elements that changed, to name them in a report.
  const touched = new Set();
  const forEver = live.map((role) => `[role~="${role}"]`).concat("progress").join(", ");
  const of = (node) => (node.nodeType === 1 ? node : node.parentElement);
  const noted = (record) => {
    const e = of(record.target);
    if (e) touched.add(e);
  };
  const changed = (all) => {
    // What changes inside a part that says it changes for ever is not counted.
    const records = all.filter((r) => !of(r.target)?.closest(forEver));
    // From the last one back: what a record left behind is what the next one of the same place found.
    const found = new Map();
    let n = 0;
    for (const r of [...records].reverse()) {
      if (r.type === "childList") {
        n++;
        noted(r);
        continue;
      }
      const its = found.get(r.target) ?? new Map(), place = `${r.attributeNamespace ?? ""} ${r.attributeName ?? ""}`;
      const left = its.has(place) ? its.get(place) : r.type === "attributes" ? r.target.getAttributeNS(r.attributeNamespace, r.attributeName) : r.target.data;
      if (left !== r.oldValue) n++, noted(r);
      found.set(r.target, its.set(place, r.oldValue));
    }
    return n;
  };
  const observer = new MutationObserver((records) => (count += changed(records)));
  observer.observe(document, { subtree: true, childList: true, attributes: true, attributeOldValue: true, characterData: true, characterDataOldValue: true });
  window.__tree = {
    where() {
      const known = globalThis.__called?.();
      const out = [...touched].map((e) => {
        const name = known?.get(e)?.name;
        if (name && !name.endsWith('""')) return name;
        const words = (e.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
        return words ? `<${e.tagName.toLowerCase()}> with "${words}"` : `<${e.tagName.toLowerCase()}>`;
      });
      touched.clear();
      return [...new Set(out)].slice(0, 3);
    },
    take() {
      const n = count + changed(observer.takeRecords());
      count = 0;
      return n;
    },
    quietly(write) {
      count += changed(observer.takeRecords());
      const out = write();
      observer.takeRecords();
      return out;
    },
  };
}
