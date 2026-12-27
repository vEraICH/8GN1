import * as React from "react";

type AnyProps = Record<string, unknown>;

/** The ref of an element. React 19 keeps it in the props; React 18 keeps it on the element, and
 *  each warns when asked the other's way. So ask only the way of the React that is running. */
const refInProps = Number.parseInt(React.version, 10) >= 19;
function refOf(element: React.ReactElement): React.Ref<unknown> | undefined {
  if (refInProps) return ((element.props as AnyProps).ref as React.Ref<unknown> | undefined) ?? undefined;
  return (element as unknown as { ref?: React.Ref<unknown> }).ref ?? undefined;
}

function setRef(ref: React.Ref<unknown> | undefined, value: unknown) {
  if (typeof ref === "function") ref(value);
  else if (ref) (ref as React.MutableRefObject<unknown>).current = value;
}

/** The slot's props and the child's props as one set. The child's own win, with four exceptions:
 *  class names are joined, styles are merged, an event handler on both sides calls the child's
 *  first and then the slot's, and both refs are set. */
function merge(slot: AnyProps, child: AnyProps): AnyProps {
  const out: AnyProps = { ...slot, ...child };
  for (const name of Object.keys(slot)) {
    const ours = slot[name];
    const theirs = child[name];
    if (name === "className") out.className = [ours, theirs].filter(Boolean).join(" ") || undefined;
    else if (name === "style") out.style = { ...(ours as object), ...(theirs as object) };
    else if (/^on[A-Z]/.test(name) && typeof ours === "function" && typeof theirs === "function") {
      out[name] = (...args: unknown[]) => {
        (theirs as (...a: unknown[]) => void)(...args);
        (ours as (...a: unknown[]) => void)(...args);
      };
    }
  }
  return out;
}

export interface SlotProps extends React.HTMLAttributes<HTMLElement> {
  children?: React.ReactNode;
}

/** Puts its props on its one child element and draws nothing of its own. It is what `asChild`
 *  stands on: `<Button asChild><a href="…">Open</a></Button>` draws a link that looks and behaves
 *  like a Button. The child must be exactly one element. */
export const Slot = React.forwardRef<HTMLElement, SlotProps>(({ children, ...props }, ref) => {
  if (!React.isValidElement(children)) {
    if (React.Children.count(children) > 1) throw new Error("asChild needs exactly one child element.");
    return null;
  }
  const child = children as React.ReactElement<AnyProps>;
  const childRef = refOf(child);
  const merged = merge(props as AnyProps, child.props);
  merged.ref =
    ref || childRef
      ? (node: unknown) => {
          setRef(ref, node);
          setRef(childRef, node);
        }
      : undefined;
  return React.cloneElement(child, merged);
});
Slot.displayName = "Slot";
