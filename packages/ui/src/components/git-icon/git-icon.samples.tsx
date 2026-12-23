import { GitIcon } from "./git-icon";

const row = { display: "flex", alignItems: "center", gap: 16 } as const;

/** The four kinds: branch, commit, pull request and merge. */
export const kinds = () => (
  <div style={row} className="text-foreground-2">
    <GitIcon kind="branch" size="lg" />
    <GitIcon kind="commit" size="lg" />
    <GitIcon kind="pull-request" size="lg" />
    <GitIcon kind="merge" size="lg" />
  </div>
);

/** The three sizes: small, medium (the default) and large. */
export const sizes = () => (
  <div style={row} className="text-foreground-2">
    <GitIcon kind="branch" size="sm" />
    <GitIcon kind="branch" size="md" />
    <GitIcon kind="branch" size="lg" />
  </div>
);

/** In rows that already say what each thing is: `decorative` hides the icon from screen readers. */
export const decorative = () => (
  <div style={{ display: "grid", gap: 6 }} className="text-sm text-foreground">
    <span style={{ ...row, gap: 6 }}>
      <GitIcon kind="branch" decorative className="text-muted" /> Branch harbour-map
    </span>
    <span style={{ ...row, gap: 6 }}>
      <GitIcon kind="pull-request" decorative className="text-muted" /> Pull request 18, open
    </span>
    <span style={{ ...row, gap: 6 }}>
      <GitIcon kind="merge" decorative className="text-muted" /> Merged on 12 March
    </span>
  </div>
);
