import { Checkbox, Field, Input, Select, Textarea } from "./input";

/** A text input: empty with a placeholder, and filled. */
export const textInput = () => (
  <div className="flex flex-col gap-3 max-w-xs">
    <Input aria-label="Project name" placeholder="Project name" />
    <Input aria-label="Project name, filled" defaultValue="Harbour redesign" />
  </div>
);

/** Disabled, read-only and invalid. An invalid input sets `aria-invalid`. */
export const inputStates = () => (
  <div className="flex flex-col gap-3 max-w-xs">
    <Input aria-label="Disabled" defaultValue="Cannot be changed" disabled />
    <Input aria-label="Read-only" defaultValue="Read-only value" readOnly />
    <Input aria-label="Invalid" defaultValue="not-an-email" aria-invalid="true" />
  </div>
);

/** A multi-line text area. It can be resized downwards. */
export const textarea = () => (
  <div className="flex flex-col gap-3 max-w-xs">
    <Textarea aria-label="Notes" placeholder="Add a note" />
    <Textarea aria-label="Notes, filled" defaultValue={"First line of the note.\nSecond line of the note."} />
  </div>
);

/** The native select, styled. It opens the platform's own picker. */
export const select = () => (
  <div className="flex items-center gap-2">
    <Select aria-label="Sort by" defaultValue="updated">
      <option value="updated">Last updated</option>
      <option value="created">Date created</option>
      <option value="name">Name</option>
    </Select>
    <Select aria-label="Sort by, disabled" defaultValue="name" disabled>
      <option value="name">Name</option>
    </Select>
  </div>
);

/** Checkboxes: unchecked, checked and disabled, each with a visible label. */
export const checkbox = () => (
  <div className="flex flex-col gap-2">
    <label className="flex items-center gap-2 text-sm text-foreground">
      <Checkbox /> Send me a summary
    </label>
    <label className="flex items-center gap-2 text-sm text-foreground">
      <Checkbox defaultChecked /> Include archived items
    </label>
    <label className="flex items-center gap-2 text-sm text-muted">
      <Checkbox disabled /> Not available on this plan
    </label>
  </div>
);

/** A field gives a control its label and a hint underneath. */
export const fieldWithHint = () => (
  <div className="flex flex-col gap-3 max-w-xs">
    <Field htmlFor="sample-name" label="Display name" hint="Shown beside your comments.">
      <Input id="sample-name" defaultValue="Robin" />
    </Field>
  </div>
);

/** A field with an error. The error replaces the hint, and the control is marked invalid. */
export const fieldWithError = () => (
  <div className="flex flex-col gap-3 max-w-xs">
    <Field htmlFor="sample-email" label="Email" hint="We only use it to sign you in." error="Enter an email address, such as name@example.com.">
      <Input id="sample-email" defaultValue="robin" aria-invalid="true" />
    </Field>
  </div>
);
