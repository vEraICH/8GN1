import * as React from "react";
import { Pagination, type PaginationProps } from "./pagination";

/** `Pagination` holds no state, so each sample keeps the page. */
function Live({ start, ...props }: Omit<PaginationProps, "page" | "onPageChange"> & { start: number }) {
  const [page, setPage] = React.useState(start);
  return <Pagination page={page} onPageChange={setPage} {...props} />;
}

/** A few pages: every number is shown. On a phone, previous, the page and next. */
export const basic = () => <Live start={2} pageCount={5} />;

/** With the count of what is being paged. */
export const withCount = () => <Live start={2} pageCount={16} total={312} pageSize={20} />;

/** Far from both ends: the pages between are left out. */
export const inTheMiddle = () => <Live start={8} pageCount={16} />;

/** In another language: every word it draws or says is an option. */
export const otherWords = () => (
  <Live
    start={2}
    pageCount={16}
    total={312}
    pageSize={20}
    label="Pages"
    previousLabel="Précédent"
    nextLabel="Suivant"
    numberLabel={(page) => `Page ${page}`}
    pageLabel={(page, pageCount) => `Page ${page} sur ${pageCount}`}
    countLabel={(from, to, total) => `${from} à ${to} sur ${total}`}
  />
);

/** At the first page and at the last, one button leads nowhere. */
export const atTheEnds = () => (
  <div className="flex flex-col gap-4">
    <Live start={1} pageCount={16} label="Pages of the first list" />
    <Live start={16} pageCount={16} label="Pages of the second list" />
  </div>
);
