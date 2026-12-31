import { Checkbox, Field, Input, Select, Textarea } from "./input";

/** A text input: empty with a placeholder, and filled. */
export const textInput = () => (
  <div className="flex flex-col gap-3 max-w-xs">
    <Input aria-label="Project name" placeholder="Project name" />
    <Input aria-label="Project name, filled" defaultValue="Harbour redesign" />
  </div>
);

/** The four heights. A field and a select of one size are the same height. */
export const sizes = () => (
  <div className="flex max-w-xs flex-col gap-3">
    {(["xs", "sm", "md", "lg"] as const).map((size) => (
      <div key={size} data-sample-lineup className="flex gap-2">
        <Input size={size} aria-label={`Name, ${size}`} defaultValue={`Size ${size}`} />
        <Select size={size} aria-label={`Sort by, ${size}`} defaultValue="name">
          <option value="name">Name</option>
        </Select>
      </div>
    ))}
  </div>
);

/** Disabled, read-only and invalid. An invalid input or select sets `aria-invalid`. */
export const inputStates = () => (
  <div className="flex flex-col gap-3 max-w-xs">
    <Input aria-label="Disabled" defaultValue="Cannot be changed" disabled />
    <Input aria-label="Read-only" defaultValue="Read-only value" readOnly />
    <Input aria-label="Invalid" defaultValue="not-an-email" aria-invalid="true" />
    <Select aria-label="Invalid choice" defaultValue="none" aria-invalid="true">
      <option value="none">Choose an order</option>
    </Select>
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
    <label className="flex items-center gap-2 text-small role-default">
      <Checkbox /> Send me a summary
    </label>
    <label className="flex items-center gap-2 text-small role-default">
      <Checkbox defaultChecked /> Include archived items
    </label>
    <label className="flex items-center gap-2 text-small role-subtle">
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

/** Disabled, each beside the same control that can be used. Read-only is not disabled. */
export const disabled = () => (
  <div className="flex max-w-xs flex-col gap-3">
    {[false, true].map((off) => (
      <div key={String(off)} className="flex flex-col gap-2">
        <Input aria-label={off ? "Name, disabled" : "Name"} defaultValue="Harbour redesign" disabled={off} />
        <Textarea aria-label={off ? "Notes, disabled" : "Notes"} defaultValue="First line of the note." disabled={off} />
        <Select aria-label={off ? "Sort by, disabled" : "Sort by"} defaultValue="name" disabled={off}>
          <option value="name">Name</option>
        </Select>
        <label className="flex items-center gap-2 text-small">
          <Checkbox defaultChecked disabled={off} />
          {off ? "Send a copy, disabled" : "Send a copy"}
        </label>
      </div>
    ))}
  </div>
);

/** Beside its label, as in a panel of details: plain text, a control, and one with an error. */
export const horizontal = () => (
  <div className="max-w-xs">
    <Field label="Created" orientation="horizontal">
      3 March
    </Field>
    <Field htmlFor="row-status" label="Status" orientation="horizontal">
      <Select id="row-status" size="sm" aria-label="Status: In progress" defaultValue="doing">
        <option value="doing">In progress</option>
      </Select>
    </Field>
    <Field htmlFor="row-estimate" label="Estimate" orientation="horizontal" error="Enter a number of hours.">
      <Input id="row-estimate" size="sm" aria-label="Estimate: six" defaultValue="six" aria-invalid="true" />
    </Field>
  </div>
);
