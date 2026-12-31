"use client";

import * as React from "react";
import { Button, Input } from "@8gn1/ui";

/* What the link panel of the Rich mode holds: one field for the address, "Apply", and on a link "Remove". */

export const LINK_REFUSED = "This address cannot be used.";

export interface LinkFieldsProps {
  /** The address of the link the cursor is on, or "". */
  start: string;
  /** A link is there to take off. */
  removable: boolean;
  /** Says whether the address could be used. */
  onApply: (typed: string) => boolean;
  onRemove: () => void;
}

export function LinkFields({ start, removable, onApply, onRemove }: LinkFieldsProps) {
  const [address, setAddress] = React.useState(start);
  const [refused, setRefused] = React.useState(false);
  const id = React.useId();
  const apply = () => {
    if (!onApply(address)) setRefused(true);
  };
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-1">
        {/* `type="url"`, so that a phone takes it for an address from the first letter: with `autoCapitalize` alone, iOS 18.2
            could begin it with a capital (#670). `form` names no form, so the field is in none: a form around the editor would
            else be held back by the browser while the field holds an address without "https://". */}
        <Input
          type="url"
          form="8gn1-in-no-form"
          aria-label="Address"
          placeholder="https://"
          inputMode="url"
          dir="ltr" // an address is read from the left, also on a page from the right
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          size="sm"
          className="min-w-0 flex-1"
          value={address}
          aria-invalid={refused || undefined}
          aria-describedby={refused ? id : undefined}
          onChange={(event) => {
            setAddress(event.target.value);
            setRefused(false);
          }}
          onKeyDown={(event) => {
            // The Enter that ends a word in Japanese is the input method's. Safari marks it with 229.
            if (event.key !== "Enter" || event.nativeEvent.isComposing || event.keyCode === 229) return;
            event.preventDefault(); // the form around the editor is not sent
            if (!event.repeat) apply();
          }}
        />
        <Button type="button" size="sm" onClick={apply}>
          Apply
        </Button>
        {removable ? (
          <Button type="button" size="sm" variant="ghost" onClick={onRemove}>
            Remove
          </Button>
        ) : null}
      </div>
      {refused ? (
        <p id={id} role="alert" className="text-small text-danger">
          {LINK_REFUSED}
        </p>
      ) : null}
    </div>
  );
}
