// The bar at the very top of the first page, under the menu: the stage of the newest release, and what that asks of a
// reader. It scrolls away with the page, and the menu stays.
import type { Host } from "./chrome";
import { early } from "./record";

export function Early({ host }: { host: Host }) {
  if (!early) return null;
  return (
    <aside className="x-early" aria-label="Stage of the package">
      <p className="x-wrap">
        <b>
          {early.label}
          <span className="sr-only">:</span>
        </b>{" "}
        <span>
          {early.says} <a href={host.href({ kind: "upgrade" })}>{early.more}</a>
        </span>
      </p>
    </aside>
  );
}
