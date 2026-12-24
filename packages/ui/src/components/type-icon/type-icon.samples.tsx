import { TYPE_LABEL, TypeIcon, type WorkItemTypeKey } from "./type-icon";

const types: WorkItemTypeKey[] = ["task", "bug", "enhancement", "change_request"];

/** The four types: task, bug, enhancement and change request. */
export const allTypes = () => (
  <div className="flex items-center gap-4 text-foreground-2">
    {types.map((t) => (
      <TypeIcon key={t} type={t} size="lg" />
    ))}
  </div>
);

/** The three sizes: small, medium (the default) and large. */
export const sizes = () => (
  <div className="flex items-center gap-4 text-foreground-2">
    <TypeIcon type="bug" size="sm" />
    <TypeIcon type="bug" size="md" />
    <TypeIcon type="bug" size="lg" />
  </div>
);

/** Next to its name, written with `TYPE_LABEL`. The icon takes the colour of the text around it. */
export const withName = () => (
  <div className="grid gap-1.5">
    {types.map((t) => (
      <span key={t} className="flex items-center gap-1.5 text-sm text-foreground">
        <TypeIcon type={t} aria-hidden className="text-muted" /> {TYPE_LABEL[t]}
      </span>
    ))}
  </div>
);
