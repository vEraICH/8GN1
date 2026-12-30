"use client";

import * as React from "react";
import { cn } from "@8gn1/ui";

/** The list that "/" opens, in both modes. The focus stays in the text: the text points at the option that is chosen. */
export type SlashOption = { id: string; label: string; hint?: string; Icon?: () => React.ReactElement };

export const slashOptionId = (listId: string, option: SlashOption) => `${listId}-${option.id}`;

export const SlashList = React.forwardRef<HTMLUListElement, {
  id: string;
  options: SlashOption[];
  index: number;
  onChoose: (option: SlashOption) => void;
  className?: string;
  style?: React.CSSProperties;
}>(function SlashList({ id, options, index, onChoose, className, style }, ref) {
  return (
    <ul ref={ref} id={id} role="listbox" aria-label="Insert a block" style={style} className={cn("absolute z-20 w-56 corner-md border border-border bg-surface p-1 shadow-overlay", className)}>
      {options.map((option, i) => (
        <li
          key={option.id}
          id={slashOptionId(id, option)}
          role="option"
          aria-selected={i === index}
          onMouseDown={(event) => {
            event.preventDefault(); // the text keeps the focus
            onChoose(option);
          }}
          className={cn("flex cursor-pointer items-baseline justify-between gap-2 corner-sm px-2 py-1 text-small role-default", i === index && "bg-hover")}
        >
          {option.Icon ? (
            <span className="flex items-center gap-2 [&_svg]:size-4">
              <option.Icon />
              {option.label}
            </span>
          ) : (
            <span>{option.label}</span>
          )}
          {option.hint ? <code className="font-mono text-caption role-subtle">{option.hint}</code> : null}
        </li>
      ))}
    </ul>
  );
});
