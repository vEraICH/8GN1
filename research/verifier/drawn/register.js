// Runs before a page does. Tells the step above which functions are the library's components, and what each may write.
import * as ui from "@8gn1/ui";
import plugins from "virtual:plugins";
import writes from "virtual:writes";

const names = (globalThis.__names ??= new Map());
/** The elements that __nameTheRest has written options on. */
const written = new WeakMap();
const dashed = (name) => name.replace(/(?<=[a-z0-9])(?=[A-Z])/g, "-").toLowerCase();
for (const [name, type] of [ui, ...plugins].flatMap((from) => Object.entries(from))) {
  const component = /^[A-Z][a-z]/.test(name) && (typeof type === "function" || type?.$$typeof);
  if (component && !names.has(type)) names.set(type, { name, attribute: `data-8gn1-${dashed(name)}`, options: writes[name] ?? [] });
}

// Some components do not pass attributes on. The package would write the name in them by hand; here React's own record of
// the page is asked which element is theirs. Returns the components this was needed for.
globalThis.__nameTheRest = (drawsNothing) => {
  const byHand = new Set();
  const root = [...document.querySelectorAll("*")].map((e) => e[Object.keys(e).find((k) => k.startsWith("__reactContainer$"))]).find(Boolean);
  const first = (fiber) => {
    for (let f = fiber; f; f = f.sibling) {
      if (f.tag === 5) return f.stateNode;
      const inside = f.tag === 4 ? null : first(f.child);
      if (inside) return inside;
    }
    return null;
  };
  const has = (fiber, attribute) => {
    for (let f = fiber; f; f = f.sibling) if ((f.tag === 5 && f.stateNode.hasAttribute(attribute)) || has(f.child, attribute)) return true;
    return false;
  };
  const empty = (fiber, attribute) => {
    for (let f = fiber; f; f = f.sibling) {
      // Also one that was written here at an earlier look: an option can be another at another width.
      if (f.tag === 5 && (f.stateNode.getAttribute(attribute) === "" || written.get(f.stateNode) === attribute)) return f.stateNode;
      const inside = empty(f.child, attribute);
      if (inside) return inside;
    }
    return null;
  };
  const visit = (fiber) => {
    for (let f = fiber; f; f = f.sibling) {
      const found = names.get(f.elementType);
      // A component that writes its own name, with no options, and takes no other attributes: the step above handed it
      // the options, and they are written here. Without them the reader guesses the usual value.
      const handed = found && f.memoizedProps?.[found.attribute];
      const own = handed && empty(f.child, found.attribute);
      if (own) {
        // Only when it says something else: a page may listen to what is written on it.
        if (own.getAttribute(found.attribute) !== handed) own.setAttribute(found.attribute, handed);
        written.set(own, found.attribute);
      }
      if (found && !drawsNothing.includes(found.name) && !has(f.child, found.attribute)) {
        const element = first(f.child);
        if (element) {
          element.setAttribute(found.attribute, f.memoizedProps?.[found.attribute] ?? "");
          byHand.add(found.name);
        }
      }
      visit(f.child);
    }
  };
  visit(root?.stateNode?.current ?? root);
  return [...byHand];
};
