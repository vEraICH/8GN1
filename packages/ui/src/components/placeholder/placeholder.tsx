"use client";

import * as React from "react";

export interface PlaceholderProps extends React.HTMLAttributes<HTMLSpanElement> {}

/**
 * A stand-in that proves the package builds, types and packs.
 * It is removed when the real components arrive.
 */
export function Placeholder(props: PlaceholderProps) {
  return <span data-8gn1="placeholder" {...props} />;
}
