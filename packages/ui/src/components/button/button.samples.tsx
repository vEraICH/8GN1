import { Field } from "../input/input";
import { Button } from "./button";

/**
 * Samples are the one source for the catalogue, the screenshot tests and the docs.
 * Each named export is one sample: a function that returns what to render.
 * Text is invented. A sample shows the component alone, with no layout of its own
 * beyond a row or a column.
 */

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

/** The four sizes: xs, sm, md (default) and lg. Every control has the same four. */
export const sizes = () => (
  <div data-sample-lineup className="flex items-center gap-2 flex-wrap">
    <Button size="xs">Extra small</Button>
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
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

/** An icon beside the label, and an icon-only button. The icon-only button names itself with `aria-label`. */
export const withIcon = () => (
  // A line-up: two forms of one "Add", with its word and with its icon only.
  <div data-sample-lineup className="flex items-center gap-2 flex-wrap">
    <Button>{plus} New item</Button>
    <Button variant="secondary">{plus} Add</Button>
    <Button variant="ghost" iconOnly aria-label="Add">
      {plus}
    </Button>
  </div>
);

/** `iconOnly` at every size: a square as tall as the controls of that size beside it. */
export const iconOnly = () => (
  <div data-sample-lineup className="flex items-center gap-2 flex-wrap">
    <Button variant="secondary" size="xs" iconOnly aria-label="Add">
      {plus}
    </Button>
    <Button variant="secondary" size="sm" iconOnly aria-label="Add">
      {plus}
    </Button>
    <Button variant="secondary" iconOnly aria-label="Add">
      {plus}
    </Button>
    <Button variant="secondary" size="lg" iconOnly aria-label="Add">
      {plus}
    </Button>
  </div>
);

/** The action is running: in each variant, and on an icon-only button. Each stays as wide as it was. */
export const loading = () => (
  <div data-sample-lineup className="flex items-center gap-2 flex-wrap">
    <Button loading>Save</Button>
    <Button variant="secondary" loading>
      Duplicate
    </Button>
    <Button variant="outline" loading>
      Export
    </Button>
    <Button variant="ghost" loading>
      Cancel
    </Button>
    <Button variant="destructive" loading>
      Delete
    </Button>
    <Button variant="secondary" iconOnly loading aria-label="Add">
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

/** Values that read as text and open a picker, in horizontal fields, with a plain text row for comparison. */
export const inline = () => (
  <div className="max-w-xs">
    <Field label="Owner" orientation="horizontal">
      <Button variant="inline" size="sm" aria-label="Owner: Robin Stone">Robin Stone</Button>
    </Field>
    <Field label="Created" orientation="horizontal">
      3 March
    </Field>
    <Field label="Status" orientation="horizontal">
      <Button variant="inline" size="sm" aria-label="Status: In progress">
        <span aria-hidden className="h-2 w-2 rounded-full bg-warning" />
        In progress
      </Button>
    </Field>
    <Field label="Reviewer" orientation="horizontal">
      <Button variant="inline" size="sm" aria-label="Reviewer: nobody" className="text-placeholder">
        Nobody
      </Button>
    </Field>
    <Field label="Priority" orientation="horizontal">
      {/* A `PopoverTrigger` or `DropdownMenuTrigger` sets this by itself; here it is set by hand. */}
      <Button variant="inline" size="sm" aria-label="Priority: High" data-state="open">High</Button>
    </Field>
    <Field label="Project" orientation="horizontal">
      <Button variant="inline" size="sm" aria-label="Project: Harbour redesign" disabled>Harbour redesign</Button>
    </Field>
  </div>
);

const ruler = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
    <path d="M3 8h18v8H3zM7 8v3M11 8v5M15 8v3" />
  </svg>
);

/** Switches: off, then on, with a word and with an icon only, as `ghost`, `secondary` and `outline`. */
export const pressed = () => (
  <div className="flex flex-col gap-2">
    {(["ghost", "secondary", "outline"] as const).map((variant) => (
      <div key={variant} data-sample-lineup className="flex items-center gap-2 flex-wrap">
        <Button variant={variant} pressed={false}>Preview</Button>
        <Button variant={variant} pressed>Preview</Button>
        <Button variant={variant} pressed={false} iconOnly aria-label="Ruler">
          {ruler}
        </Button>
        <Button variant={variant} pressed iconOnly aria-label="Ruler">
          {ruler}
        </Button>
      </div>
    ))}
  </div>
);
