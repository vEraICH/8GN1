import * as React from "react";

/** One label and its value in a task's rail: the row the app used in Edit mode, now the only layout. */
export function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid min-h-9 grid-cols-[72px_minmax(0,1fr)] items-center gap-2 rounded-[7px] px-1 py-1 text-sm max-sm:min-h-12 max-sm:grid-cols-[96px_minmax(0,1fr)] max-sm:border-b max-sm:border-border max-sm:py-0 max-sm:text-[16px]">
      <span className="text-muted">{label}</span>
      <span className="min-w-0">{children}</span>
    </div>
  );
}
