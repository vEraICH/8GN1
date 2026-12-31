"use client";

import * as React from "react";

/* How a `Field`'s message is tied to its control without a word from the app. A `Field` with a message says which `id` it is
   for and what the message is called, and the control with that `id` names it in `aria-describedby`. A `Field` inside
   another adds its own to what it is inside. */
export const Described = React.createContext<ReadonlyMap<string, string>>(new Map());

/** The `aria-describedby` of the control with this `id`: what it was given, and then the message of its `Field`. */
export function useDescribedBy(id: string | undefined, given: string | undefined) {
  const message = React.useContext(Described).get(id ?? "");
  return [given, message].filter(Boolean).join(" ") || undefined;
}
