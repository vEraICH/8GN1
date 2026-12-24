import { Skeleton } from "./skeleton";

/** Lines of text. Give each block a height and a width; make the last line shorter. */
export const lines = () => (
  <div className="grid gap-2 max-w-sm">
    <Skeleton className="h-4 w-full" />
    <Skeleton className="h-4 w-full" />
    <Skeleton className="h-4 w-2/3" />
  </div>
);

/** A row with a round picture, a name and a line under it. `rounded-full` makes the circle. */
export const row = () => (
  <div className="flex gap-3 items-center max-w-sm">
    <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
    <div className="grid gap-1.5 flex-1">
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-3 w-4/5" />
    </div>
  </div>
);

/** A whole card: the blocks sit where the title, the text and the button will be. */
export const card = () => (
  <div className="grid gap-3 max-w-sm rounded-lg border border-border bg-surface p-4">
    <Skeleton className="h-5 w-2/5" />
    <div className="grid gap-2">
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
    </div>
    <Skeleton className="h-8 w-24" />
  </div>
);
