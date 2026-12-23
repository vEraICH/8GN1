import { Avatar } from "./avatar";

const row = { display: "flex", alignItems: "center", gap: 12 } as const;

/** An invented picture, drawn for this sample. */
const picture =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#f2b84b"/><circle cx="20" cy="16" r="7" fill="#7a4b12"/><path d="M6 40a14 14 0 0128 0z" fill="#7a4b12"/></svg>',
  );

/** A person, in the three sizes: small, medium (the default) and large. The letters are the fallback. */
export const sizes = () => (
  <div style={row}>
    <Avatar size="sm" fallback="RS" />
    <Avatar fallback="RS" />
    <Avatar size="lg" fallback="RS" />
  </div>
);

/** An agent: squarer, and in the review colour, so it is never taken for a person. */
export const agent = () => (
  <div style={row}>
    <Avatar kind="agent" size="sm" fallback="AI" />
    <Avatar kind="agent" fallback="AI" />
    <Avatar kind="agent" size="lg" fallback="AI" />
  </div>
);

/** With a picture. The letters show until the picture loads, and stay if it fails. */
export const withPicture = () => (
  <div style={row}>
    <Avatar size="lg" src={picture} alt="Robin Stone" fallback="RS" />
    <Avatar size="lg" fallback="?" />
  </div>
);

/** Next to a name, the usual place for one. */
export const withName = () => (
  <div style={{ display: "grid", gap: 8 }}>
    <span className="text-sm text-foreground" style={{ ...row, gap: 8 }}>
      <Avatar fallback="RS" aria-hidden /> Robin Stone
    </span>
    <span className="text-sm text-foreground" style={{ ...row, gap: 8 }}>
      <Avatar kind="agent" fallback="AI" aria-hidden /> Review agent
    </span>
  </div>
);
