import * as React from "react";
import { Avatar } from "../avatar/avatar";
import { cn } from "../../lib/cn";

/* Overlapping avatars for "these people": the watchers of an item, the members of a project.
   - The ring between one disc and the next is the surface colour, so the stack stands on a surface.
   - Nobody is left out in silence: who does not fit is counted in a last disc.
   - A screen reader hears one picture with everyone's name, and not the letters after it. */

export interface StackedPerson {
  id: string;
  /** Their full name. The stack makes the letters from it. */
  name: string;
  kind?: "human" | "agent";
  src?: string;
}

export interface AvatarStackProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** The group, in the order to show them. */
  people: StackedPerson[];
  /** How many avatars before the count. Past about five they stop being told apart. */
  max?: number;
  /** How large each avatar is. */
  size?: "sm" | "md" | "lg";
  /** What a screen reader reads for the group. Without it, every name. Empty when the words beside it name the people: then nothing is read. */
  label?: string;
}

/** The gap to the disc before it, drawn in the surface colour. A border would be a second one beside the avatar's own.
 *  Every disc is positioned, the count too, so that each is painted over the one before it and never under it. */
const DISC = "relative flex-none ring-2 ring-surface first:ms-0";
/** How far a disc lies on the one before it, on the side where the row begins. A small disc has little room beside
 *  its letters, and the gap alone takes two pixels of it, so the overlap grows with the size. */
const OVERLAP = { sm: "-ms-0", md: "-ms-0.5", lg: "-ms-1" };
/** The count is part of the mark, like the letters beside it, so it has a colour and a weight and no text role.
 *  It is as wide as a disc, and wider when the number needs it. */
const COUNT = { sm: "h-4 min-w-4 letters-sm", md: "h-5 min-w-5 letters-md", lg: "h-7 min-w-7 letters-lg" };

export function AvatarStack({ people, max = 3, size = "sm", label, className, ...props }: AvatarStackProps) {
  const shown = people.slice(0, max);
  const hidden = people.length - shown.length;

  if (people.length === 0) return null;

  const name = label ?? people.map((p) => p.name).join(", ");
  // A picture without a name is worse than none.
  const read = name || props["aria-label"] || props["aria-labelledby"] ? { role: "img", "aria-label": name || undefined } : { "aria-hidden": true };
  return (
    <span data-8gn1-avatar-stack="" {...read} className={cn("inline-flex items-center", className)} {...props}>
      {shown.map((p) => (
        <Avatar aria-hidden key={p.id} size={size} kind={p.kind} src={p.src} fallback={initials(p.name)} className={cn(DISC, OVERLAP[size])} />
      ))}
      {hidden > 0 ? (
        <span aria-hidden className={cn("inline-flex select-none items-center justify-center rounded-full border border-border bg-surface-2 px-px font-semibold text-muted", COUNT[size], DISC, OVERLAP[size])}>
          {/* A number is read from left to right in every script. Without this a page from right to left shows "3+". */}
          <bdi dir="ltr">+{hidden}</bdi>
        </span>
      ) : null}
    </span>
  );
}

/**
 * "Pat Stone" → "PS". **The one definition** — anything rendering an Avatar fallback reaches for
 * this.
 *
 * It was exported because "three app files carry their own copy and a fourth was about
 * to". By 2026-08-27 there were SEVEN, in two families that disagreed about one case: the copies in
 * the settings tables returned `"?"` for a nameless person while this one returned an empty string,
 * which renders as a blank disc. The audit consolidated onto this function and took THAT behaviour
 * with it — the weaker version was the one already in the design system, so hardening it had to come
 * before deleting the others.
 *
 * `?` rather than `""` because an Avatar with no fallback is a silent hole: it looks like a loading
 * state or a bug, where a `?` says "we do not know who this is", which is the true statement.
 */
export function initials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "?"
  );
}
