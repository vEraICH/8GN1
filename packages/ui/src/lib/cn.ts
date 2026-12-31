import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// The theme has class names of its own, and the merge must be told what each one is. Without this
// it takes every unknown `text-…` for a text colour, and `cn("text-small", "text-muted")` loses
// the size without a word. A name added to the theme is added here too; cn.test.ts holds the list.
const twMerge = extendTailwindMerge<"control" | "corner" | "role" | "label" | "dialog" | "ring" | "letters" | "forced-fill" | "forced-edge" | "forced-waiting" | "forced-off" | "mirrored">({
  extend: {
    // The type ladder: sizes, like text-small.
    theme: { text: ["caption", "small", "body", "title", "heading"] },
    classGroups: {
      // The four control heights. Each sets a height and a text size.
      control: ["control-xs", "control-sm", "control-md", "control-lg"],
      // The three corners of the corner dial.
      corner: ["corner-sm", "corner-md", "corner-lg"],
      // The three text roles. Each sets a colour and a weight.
      role: ["role-default", "role-strong", "role-subtle"],
      // The small capital label. It sets a size, a weight, a colour, capitals and letter spacing.
      label: ["text-label"],
      // The border of a dialog. It sets a width, a style and a colour.
      dialog: ["border-dialog"],
      // The focus ring, outside or inside. One element has one.
      ring: ["focus-ring", "focus-ring-inside"],
      // The letters in an avatar. They set a text size.
      letters: ["letters-sm", "letters-md", "letters-lg"],
      // What is drawn with forced colours. They touch nothing without them, so none replaces a plain class.
      "forced-fill": ["forced-chosen", "forced-line"],
      "forced-edge": ["forced-edge", "forced-edge-2", "forced-no-edge"],
      "forced-waiting": ["forced-waiting"],
      "forced-off": ["forced-off"],
      // A drawing seen in a mirror. It sets a scale.
      mirrored: ["mirrored"],
    },
    conflictingClassGroups: {
      control: ["h", "size", "font-size"],
      h: ["control"],
      size: ["control"],
      corner: ["rounded"],
      rounded: ["corner"],
      role: ["text-color", "font-weight", "label"],
      "text-color": ["role"],
      "font-weight": ["role"],
      label: ["font-size", "leading", "font-weight", "tracking", "text-transform", "text-color", "role"],
      "font-size": ["label", "letters"],
      letters: ["font-size"],
      dialog: ["border-w", "border-style", "border-color"],
      mirrored: ["scale", "scale-x", "scale-y"],
      scale: ["mirrored"],
      "scale-x": ["mirrored"],
      "scale-y": ["mirrored"],
    },
  },
});

/** Merge class names, resolving conflicting Tailwind utilities (last wins). */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
