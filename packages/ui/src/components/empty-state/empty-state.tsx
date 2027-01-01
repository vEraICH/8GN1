import * as React from "react";
import { cn } from "../../lib/cn";

/**
 * The shared "there is nothing to show" surface.
 *
 * Split out of earlier toast work, which wanted arrival motion on the empty↔populated swap and found there was
 * nowhere to put it: three surfaces each hand-rolled their own empty state, so the motion would have
 * been hand-rolled three times too — against rule 6, and the reason those three had already drifted
 * into three different paddings and three different type sizes.
 *
 * Reading them turned up two genuinely different things rather than one component used three ways:
 *
 *  - a PANEL empty state (the inbox, a filtered list) — centred, optionally an icon, room for a hint
 *    and one recovery action;
 *  - an INLINE placeholder (a board lane) — a single quiet line sitting inside a live drop target,
 *    where an icon and a 56px pad would push the column's real content around.
 *
 * `compact` is that second case, and it is a boolean rather than a variant system because there is
 * exactly one axis of difference and inventing a scale for it would be inventing work.
 *
 * The arrival motion lives on `data-8gn1-arrive` in the token layer, not here, so the populated
 * branch of the same ternary can use the identical rule — the swap has to move at one speed in both
 * directions or it reads as two different transitions fighting.
 */
// `title` is omitted from the DOM attributes and redefined: the native one is a string tooltip, and
// this one is the visible line, which can carry markup. Keeping both under one name would silently
// narrow it to a string the first time someone passed an element.
export interface EmptyStateProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  /** The one-line statement of what is not here. Written as a fact, not an apology. */
  title: React.ReactNode;
  /** Optional second line: what to do about it, when there IS something to do. */
  hint?: React.ReactNode;
  /** Optional recovery control — the filtered-list case, where the reader caused the emptiness. */
  action?: React.ReactNode;
  /** Optional mark above the title. Skipped in `compact`, where it would cost more room than it earns. */
  icon?: React.ReactNode;
  /** Inline placeholder rather than a panel: a board lane, a narrow column. */
  compact?: boolean;
}

export function EmptyState({
  title,
  hint,
  action,
  icon,
  compact = false,
  className,
  ...props
}: EmptyStateProps) {
  if (compact) {
    return (
      <p
        data-8gn1-arrive=""
        data-8gn1-empty-state=""
        className={cn("corner-sm wrap-break-word px-2 py-4 text-center text-small role-subtle", className)}
        {...(props as React.HTMLAttributes<HTMLParagraphElement>)}
      >
        {title}
      </p>
    );
  }

  return (
    <div
      data-8gn1-arrive=""
      data-8gn1-empty-state=""
      // A column of `100%`, not of the longest word, so that a word too long for the line breaks. Where a parent asks for
      // the smallest width it counts as `auto`, so no ordinary word is cut in a row.
      className={cn("grid h-full grid-cols-[100%] place-items-center px-4 py-14 text-center", className)}
      {...props}
    >
      <div className="max-w-full wrap-break-word">
        {/* aria-hidden: the icon restates the title, and a screen reader reading both says it twice. */}
        {icon ? (
          <span aria-hidden className="mx-auto mb-2 block h-7 w-7 role-subtle opacity-60">
            {icon}
          </span>
        ) : null}
        <p className="text-body role-strong">{title}</p>
        {hint ? <p className="mt-1 text-small role-subtle">{hint}</p> : null}
        {action ? <div className="mt-3">{action}</div> : null}
      </div>
    </div>
  );
}
