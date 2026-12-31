// A living example of the block "number tiles". Read it; do not import it.
// Build your own from the same parts, with your own words and data.
import * as React from "react";
import { Card, CardContent, Skeleton } from "@8gn1/ui";

interface Tile {
  label: string;
  /** Ready to be read: currency and separators are yours. "—" when there is none. */
  value: string;
  /** The change in words, and whether it is good news. Left out where the tile compares with nothing. */
  change?: { words: string; good?: boolean };
}

const MONTH: Tile[] = [
  { label: "Revenue", value: "฿ 12,480,900.00", change: { words: "Up 8% from last month", good: true } },
  // More is not always better: here up is bad news.
  { label: "Open complaints", value: "14", change: { words: "Up 3 from last month", good: false } },
  { label: "Orders", value: "1,204", change: { words: "Down 2% from last month", good: false } },
  { label: "Average rating", value: "—", change: { words: "No ratings this month" } },
];

const LONG: Tile[] = [
  {
    label: "Revenue from subscriptions renewed after their first year, in all regions",
    value: "฿ 1,234,567,890,123.00",
    change: { words: "Up 12.5% from the same month of last year", good: true },
  },
  { label: "Returns", value: "0", change: { words: "No change from last month" } },
  { label: "Internationalisierungsrückstellungen", value: "3" },
];

/** Good news and bad news are coloured. The words say the direction without the colour. */
const tone = (good: boolean | undefined) => (good === undefined ? "role-subtle" : good ? "text-success-text" : "text-danger-text");

/** Where a tile is too narrow for the whole number, it breaks after a separator and not between two digits. The text is
 *  the same: `wbr` only marks the places. */
const breakable = (value: string) =>
  value.split(/(?<=[,.'’\u00a0\u202f])/).map((part, i) => (
    <React.Fragment key={i}>
      {i > 0 && <wbr />}
      {part}
    </React.Fragment>
  ));

/** A bar in place of a line that has not come, as tall as that line: the space beside it gives the height. Only this row
 *  is `flex`: in a `flex` line of words, the space between two of its parts would be lost. */
const Coming = ({ className }: { className: string }) => (
  <div className="flex">
    <Skeleton className={className} />
    &nbsp;
  </div>
);

function NumberTiles({ tiles, loading }: { tiles: Tile[]; loading?: boolean }) {
  return (
    // The columns follow the room the row has, not the window: one, then two, then all in a row.
    <div data-8gn1-block="number-tiles" className="@container w-full" aria-busy={loading || undefined}>
      <div className={`grid grid-cols-1 gap-3 @lg:grid-cols-2 ${tiles.length === 3 ? "@5xl:grid-cols-3" : "@5xl:grid-cols-4"}`}>
        {tiles.map((tile, i) => (
          // A tile has no state of its own, so its place is its name: two tiles may have the same label.
          <Card key={i}>
            <CardContent className="pt-3.5">
              {/* A screen reader hears the label, then what belongs to it. A long word breaks; the page never widens. */}
              <dl className="flex flex-col gap-1 wrap-anywhere">
                <dt className="text-small role-subtle">{tile.label}</dt>
                <dd className="text-heading role-strong tabular-nums">
                  {/* `bdi` keeps a number in its own order, right to left too. */}
                  {loading ? <Coming className="w-2/3" /> : <bdi>{breakable(tile.value)}</bdi>}
                </dd>
                {tile.change && (
                  <dd className={`text-small ${loading ? "" : tone(tile.change.good)}`}>
                    {loading ? <Coming className="w-1/2" /> : tile.change.words}
                  </dd>
                )}
              </dl>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

/** A month in four numbers: good news, bad news, and a number that is not there. */
export const month = () => <NumberTiles tiles={MONTH} />;

/** While the numbers are on their way: the labels stand, and each tile has the size it will have. */
export const loading = () => <NumberTiles tiles={MONTH} loading />;

/** A long label, a very long number and one very long word. */
export const long = () => <NumberTiles tiles={LONG} />;
