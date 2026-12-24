import { GitIcon } from "./git-icon";

/** The four kinds: branch, commit, pull request and merge. */
export const kinds = () => (
  <div className="flex items-center gap-4 text-foreground-2">
    <GitIcon kind="branch" size="lg" />
    <GitIcon kind="commit" size="lg" />
    <GitIcon kind="pull-request" size="lg" />
    <GitIcon kind="merge" size="lg" />
  </div>
);

/** The three sizes: small, medium (the default) and large. */
export const sizes = () => (
  <div className="flex items-center gap-4 text-foreground-2">
    <GitIcon kind="branch" size="sm" />
    <GitIcon kind="branch" size="md" />
    <GitIcon kind="branch" size="lg" />
  </div>
);

/** In rows that already say what each thing is: `decorative` hides the icon from screen readers. */
export const decorative = () => (
  <div className="grid gap-1.5 text-sm text-foreground">
    <span className="flex items-center gap-1.5">
      <GitIcon kind="branch" decorative className="text-muted" /> Branch harbour-map
    </span>
    <span className="flex items-center gap-1.5">
      <GitIcon kind="pull-request" decorative className="text-muted" /> Pull request 18, open
    </span>
    <span className="flex items-center gap-1.5">
      <GitIcon kind="merge" decorative className="text-muted" /> Merged on 12 March
    </span>
  </div>
);
