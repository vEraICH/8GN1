import type { ReactNode } from "react";
import { Breadcrumb, Breadcrumbs, Card, CardContent, ShellBar, ShellMain, Skeleton } from "@8gn1/ui";

/** The bar with the trail and the page's actions, and the page under it. */
export function Page({
  trail,
  actions,
  children,
}: {
  trail: { name: string; href?: string }[];
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <ShellBar>
        <Breadcrumbs>
          {trail.map((step, i) => (
            <Breadcrumb key={i} href={step.href} current={i === trail.length - 1}>
              {step.name}
            </Breadcrumb>
          ))}
        </Breadcrumbs>
        {actions}
      </ShellBar>
      <ShellMain>
        {/* Takes the focus after a change of place. */}
        <div id="page" tabIndex={-1} className="flex flex-col gap-4 outline-none">
          {children}
        </div>
      </ShellMain>
    </>
  );
}

/** The "number tiles" block. */
export function Tiles({
  tiles,
  loading = false,
}: {
  tiles: { label: string; value: string; detail?: string }[];
  loading?: boolean;
}) {
  return (
    <div data-8gn1-block="number-tiles" className="@container w-full" aria-busy={loading || undefined}>
      <div
        className={
          tiles.length === 3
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
