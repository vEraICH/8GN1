import { Button } from "./button";

/**
 * Samples are the one source for the catalogue, the screenshot tests and the docs.
 * Each named export is one sample: a function that returns what to render.
 * Text is invented. A sample shows the component alone, with no layout of its own
 * beyond a row or a column.
 */

const row = { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" } as const;

/** Every variant at the default size. */
export const variants = () => (
  <div data-sample-lineup className="flex items-center gap-2 flex-wrap">
    <Button variant="primary">Save</Button>
    <Button variant="secondary">Duplicate</Button>
    <Button variant="outline">Export</Button>
    <Button variant="ghost">Cancel</Button>
    <Button variant="destructive">Delete</Button>
  </div>
);

/** The three text sizes: sm, md (default) and lg. */
export const sizes = () => (
  <div data-sample-lineup className="flex items-center gap-2 flex-wrap">
    <Button size="sm">Small</Button>
    <Button size="md">Medium</Button>
    <Button size="lg">Large</Button>
  </div>
);

/** Disabled, in every variant. */
export const disabled = () => (
  <div data-sample-lineup className="flex items-center gap-2 flex-wrap">
    <Button disabled>Save</Button>
    <Button variant="secondary" disabled>
      Duplicate
    </Button>
    <Button variant="outline" disabled>
      Export
    </Button>
    <Button variant="ghost" disabled>
      Cancel
    </Button>
    <Button variant="destructive" disabled>
      Delete
    </Button>
  </div>
);

const plus = (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

/** An icon beside the label, and an icon-only button. The icon-only button names itself with `aria-label`. */
export const withIcon = () => (
  <div className="flex items-center gap-2 flex-wrap">
    <Button>{plus} New item</Button>
    <Button variant="secondary">{plus} Add</Button>
    <Button variant="ghost" size="icon" aria-label="Add">
      {plus}
    </Button>
  </div>
);

/** A link that looks like a button: `asChild` hands the styling to the element inside. */
export const asLink = () => (
  <div className="flex items-center gap-2 flex-wrap">
    <Button asChild variant="outline">
      <a href="#details">View details</a>
    </Button>
  </div>
);
