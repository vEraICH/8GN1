/**
 * What the rich editor adds to the engine's own drawing, so that the text looks as `Markdown` draws it: a single line break, the box of a task, a plain web or mail
 * address as a link, and the room before a long number. All of it is drawing only, so nothing of it is written into the text.
 *
 * The box is the browser's own, as large as in `Markdown` and in the same place. There it is switched off; here it can be ticked, so it looks as a
 * `Checkbox` does. A disabled editor fades it with the text: greyed by the browser as well, it would hide whether it is ticked. The press lands on a checkbox around it, which is also what a screen reader hears:
 * the drawn one is `inert`, so it is never heard, pressed or reached by itself. It stands beside the first line of its item, out of the line, so that it takes
 * nothing from the text and the cursor does not meet it. By finger it is 44 pixels wide, all of it before the text, and as high as its item up
 * to 44: a higher one would lie over the text under it. It is no stop of the Tab key, which would change where Tab goes from the text: the key
 * for it is Ctrl or Cmd with Shift and Enter, with the cursor in the task.
 *
 * This file ends in .tsx, though it draws with no React: the site and the picture harness look for class names in .tsx files only.
 */
import { addressFault, plainAddresses, readerOf } from "./markdown-editor.address";
import type { Kit } from "./markdown-editor.engine";
import { listRoom } from "../written-text";

/* eslint-disable @typescript-eslint/no-explicit-any -- the engine's view and nodes, as in markdown-editor.rich.tsx */

const AREA = "absolute end-full top-0 flex h-[1lh] w-5 select-none items-center pointer-coarse:-top-px pointer-coarse:h-[min(--spacing(11),calc(100%+2px))] pointer-coarse:w-11 pointer-coarse:items-start pointer-coarse:justify-end pointer-coarse:pe-1.5 pointer-coarse:pt-[calc((1lh-14px)/2+1px)]";
const BOX = "pointer-events-none m-0 size-3.5 accent-primary";

/** The task that the item starting at `pos` is, done or not. Nothing happens where the editor is off, or where there is no task. */
function tick(view: any, pos: number) {
  const item = view.state.doc.nodeAt(pos);
  if (!view.editable || item?.type.name !== "list_item" || item.attrs.checked == null) return false;
  // The history takes it as a step of its own by itself: it touches the item, never the letters beside it.
  view.dispatch(view.state.tr.setNodeMarkup(pos, undefined, { ...item.attrs, checked: !item.attrs.checked }));
  return true;
}

/** Where the task that the cursor stands in starts, the innermost one. */
function taskAt({ selection }: any): number | null {
  const { $from } = selection;
  for (let depth = $from.depth; depth > 0; depth--) {
    const node = $from.node(depth);
    if (node.type.name === "list_item") return node.attrs.checked == null ? null : $from.before(depth);
  }
  return null;
}

function box(checked: boolean, editable: boolean, press: () => void) {
  const area = document.createElement("span");
  area.className = `${AREA} ${editable ? "cursor-pointer" : ""}`;
  area.contentEditable = "false";
  area.tabIndex = -1;
  area.setAttribute("role", "checkbox");
  area.setAttribute("aria-checked", String(checked));
  area.setAttribute("aria-label", "done");
  if (!editable) area.setAttribute("aria-disabled", "true");
  const drawn = area.appendChild(document.createElement("input"));
  drawn.type = "checkbox";
  drawn.checked = checked;
  drawn.setAttribute("inert", "");
  drawn.className = BOX;
  // The press leaves the focus and the cursor where they are, and raises no keyboard on a phone.
  area.addEventListener("mousedown", (event) => event.preventDefault());
  area.addEventListener("click", (event) => {
    event.preventDefault();
    press();
  });
  // For whoever has put the focus on the box itself, as a screen reader may.
  area.addEventListener("keydown", (event) => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) press();
  });
  return area;
}

/** A single line break, drawn as `Markdown` draws it: as a line, and in a heading as a space. The engine draws a space everywhere. A break made with
 *  Shift and Enter is a line in both. */
function lineBreak(isInline: boolean, inHeading: boolean) {
  const dom = document.createElement(isInline && inHeading ? "span" : "br");
  dom.dataset.type = "hardbreak";
  dom.dataset.isInline = String(isInline);
  if (dom.tagName === "SPAN") dom.textContent = " ";
  return { dom };
}

export const asRead = (kit: Kit, editable: () => boolean) =>
  kit.$prose(
    (ctx) =>
      new kit.Plugin({
        props: {
          // A block that becomes another kind of block is drawn whole again, its breaks with it.
          nodeViews: {
            hardbreak: (node, _view, _getPos, marked) => lineBreak(!!node.attrs.isInline, marked.some((one: any) => !!one.spec.inHeading)),
          },
          decorations(state) {
            const on = editable();
            const found: InstanceType<Kit["Decoration"]>[] = [];
            state.doc.descendants((node: any, pos: number, parent: any) => {
              // Tells the break where it stands.
              if (node.type.name === "hardbreak" && parent?.type.name === "heading") found.push(kit.Decoration.node(pos, pos + 1, {}, { inHeading: true }));
              if (node.type.name === "ordered_list") {
                const room = listRoom(node.attrs.order, node.childCount);
                if (room) found.push(kit.Decoration.node(pos, pos + node.nodeSize, { style: `padding-inline-start: ${room}` }));
              }
              if (node.type.name !== "list_item" || node.attrs.checked == null) return;
              const checked = !!node.attrs.checked;
              found.push(
                kit.Decoration.widget(pos + 1, (view, at) => box(checked, on, () => tick(view, at()! - 1)), {
                  side: -1,
                  key: `task ${checked} ${on}`,
                  ignoreSelection: true,
                  stopEvent: () => true,
                }),
              );
            });
            // A plain address is letters in the document, and `Markdown` draws it as a link (#777).
            // Only a look: should it fail, the key is still taken.
            try {
              for (const { from, to, href } of plainAddresses(state.doc, readerOf(kit, ctx))) found.push(kit.Decoration.inline(from, to, { nodeName: "a", href }));
            } catch (error) {
              addressFault(error);
            }
            return kit.DecorationSet.create(state.doc, found);
          },
          handleKeyDown(view, event) {
            if (event.key !== "Enter" || !event.shiftKey || !(event.ctrlKey || event.metaKey) || event.altKey || event.isComposing) return false;
            const at = taskAt(view.state);
            if (at === null || !view.editable) return false;
            // The key is used, so what is around the editor does not get it. Held, it ticks once.
            event.stopPropagation();
            if (!event.repeat) tick(view, at);
            return true;
          },
        },
      }),
  );
