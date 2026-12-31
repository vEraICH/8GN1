import { Avatar } from "./avatar";

/** An invented picture, drawn for this sample. */
const picture =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#f2b84b"/><circle cx="20" cy="16" r="7" fill="#7a4b12"/><path d="M6 40a14 14 0 0128 0z" fill="#7a4b12"/></svg>',
  );

/** A person, in the three sizes: small, medium (the default) and large. The letters are the fallback. No name stands beside them, so each has one in `aria-label`. */
export const sizes = () => (
  <div data-sample-lineup className="flex items-center gap-3">
    <Avatar size="sm" fallback="RS" aria-label="Robin Stone" />
    <Avatar fallback="RS" aria-label="Robin Stone" />
    <Avatar size="lg" fallback="RS" aria-label="Robin Stone" />
  </div>
);

/** An agent: squarer, and in the review colour, so it is never taken for a person. */
export const agent = () => (
  // A line-up: one agent in the three sizes, so the three are read the same.
  <div data-sample-lineup className="flex items-center gap-3">
    <Avatar kind="agent" size="sm" fallback="AI" aria-label="Review agent" />
    <Avatar kind="agent" fallback="AI" aria-label="Review agent" />
    <Avatar kind="agent" size="lg" fallback="AI" aria-label="Review agent" />
  </div>
);

/** With a picture. The letters show until the picture loads, and stay if it fails. */
export const withPicture = () => (
  <div className="flex items-center gap-3">
    <Avatar size="lg" src={picture} alt="Robin Stone" fallback="RS" />
    <Avatar size="lg" fallback="?" aria-label="Unknown person" />
  </div>
);

/** Next to a name, the usual place for one. */
export const withName = () => (
  <div className="grid gap-2">
    <span className="flex items-center gap-2 text-small role-default">
      <Avatar fallback="RS" aria-hidden /> Robin Stone
    </span>
    <span className="flex items-center gap-2 text-small role-default">
      <Avatar kind="agent" fallback="AI" aria-hidden /> Review agent
    </span>
  </div>
);
