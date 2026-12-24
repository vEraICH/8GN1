import * as React from "react";
import { Avatar } from "../avatar/avatar";
import { cn } from "../../lib/cn";

/**
 * Overlapping avatars for "these people" — a watcher list, a set of assignees, the
 * members of a project.
 *
 * It exists as a DS component rather than a snippet because two details drift the moment it is
 * copied. The ring that separates one disc from the next is the SURFACE colour, so a stack pasted
 * onto a different plane grows hairlines of the wrong colour; and the overflow rule is a decision a
 * feature file reliably gets wrong — one hand-rolled version that showed three faces
 * beside the words "6 people are watching this" and never mentioned the missing three.
 *
 * It COMPOSES `Avatar` rather than restyling it, which is what keeps the one distinction the DS
 * spends colour on: an agent renders square-ish on `--review`, so a machine watching an item is
 * never mistaken for a colleague.
 *
 * No `title` attributes: the group carries one `aria-label` naming everyone, which is
 * what a screen reader should hear, and hover text on a row of 20px discs was the pattern that row
 * removed everywhere else.
 */
export interface StackedPerson {
  id: string;
  /** Full display name. The stack derives the initials so callers stop copy-pasting a helper. */
  name: string;
  kind?: "human" | "agent";
  src?: string;
}

export interface AvatarStackProps extends React.HTMLAttributes<HTMLSpanElement> {
  people: StackedPerson[];
  /** How many faces before the +N disc. Default 3 — past that the discs stop being distinguishable. */
  max?: number;
  size?: "sm" | "md" | "lg";
  /** Overrides the generated aria-label when the surrounding text already names the group. */
  label?: string;
}

export function AvatarStack({ people, max = 3, size = "sm", label, className, ...props }: AvatarStackProps) {
  const shown = people.slice(0, max);
  const hidden = people.length - shown.length;

  if (people.length === 0) return null;

  return (
    <span
      role="group"
      aria-label={label ?? people.map((p) => p.name).join(", ")}
      className={cn("inline-flex items-center", className)}
      {...props}
    >
      {shown.map((p) => (
        <Avatar
          key={p.id}
          size={size}
          kind={p.kind ?? "human"}
          src={p.src}
          fallback={initials(p.name)}
          // The ring is the surface the stack sits on, so each disc reads as separate rather than
          // as one blob. -ml on every disc but the first; `ring` over `border` because Avatar
          // already owns its border and two borders would double the hairline.
          className="-ml-1.5 ring-2 ring-surface first:ml-0"
        />
      ))}
      {hidden > 0 ? (
        <span
          aria-hidden
          className={cn(
            "-ml-1.5 inline-flex select-none items-center justify-center rounded-full border border-border bg-surface-2 font-semibold text-muted ring-2 ring-surface",
            size === "sm" && "h-4 w-4 text-[8px]",
            size === "md" && "h-5 w-5 text-[9px]",
            size === "lg" && "h-7 w-7 text-xs",
          )}
        >
          +{hidden}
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
