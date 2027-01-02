import type { ReactNode } from "react";
import { Breadcrumb, Breadcrumbs, Card, CardContent, ShellActions, ShellBar, ShellMain, Skeleton } from "@8gn1/ui";

/** The bar and the page inside the shell. `actions` are `Button`s, written as a list. */
export function Page({
  title,
  parents = [],
  actions,
  children,
}: {
  title: string;
  parents?: { name: string; to: string }[];
  actions?: ReactNode[];
  children: ReactNode;
}) {
  return (
    <>
      <ShellBar>
        <Breadcrumbs>
          {parents.map((parent) => (
            <Breadcrumb key={parent.to} href={`#${parent.to}`}>
              {parent.name}
            </Breadcrumb>
          ))}
          <Breadcrumb current>{title}</Breadcrumb>
        </Breadcrumbs>
        {actions && <ShellActions>{actions}</ShellActions>}
      </ShellBar>
      <ShellMain>
        {/* The app moves the focus here when the page changes. */}
        <div id="page" tabIndex={-1} className="flex flex-col gap-6 outline-none">
          {children}
        </div>
      </ShellMain>
    </>
  );
}

/** The number-tiles block. */
export function NumberTiles({
  tiles,
  columns,
  loading = false,
}: {
  tiles: { label: string; value: string | number; detail?: string }[];
  columns: 3 | 4;
  loading?: boolean;
}) {
  return (
    <div data-8gn1-block="number-tiles" className="@container w-full" aria-busy={loading}>
      <div
        className={
          columns === 3
            ? "grid grid-cols-1 gap-3 @lg:grid-cols-2 @5xl:grid-cols-3"
            : "grid grid-cols-1 gap-3 @lg:grid-cols-2 @5xl:grid-cols-4"
        }
      >
        {tiles.map((tile) => (
          <Card key={tile.label}>
            <CardContent className="pt-3.5">
              <dl className="flex flex-col gap-1 wrap-anywhere">
                <dt className="text-small role-subtle">{tile.label}</dt>
                <dd className="text-heading role-strong tabular-nums">
                  {loading ? (
                    <div className="flex">
                      <Skeleton className="w-2/3" />
                      &nbsp;
                    </div>
                  ) : (
                    <bdi>{tile.value}</bdi>
                  )}
                </dd>
                {tile.detail && <dd className="text-small role-subtle">{tile.detail}</dd>}
              </dl>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

/** One line of a list of details. */
export function Detail({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-small role-subtle">{term}</dt>
      <dd className="whitespace-pre-wrap wrap-anywhere">{children}</dd>
    </div>
  );
}
