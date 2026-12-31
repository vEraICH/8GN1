import { Button } from "../button/button";
import { Input } from "../input/input";
import { Density } from "./density";

const form = (name: string) => (
  <div className="grid gap-3 rounded-lg border border-border bg-surface p-4">
    <div className="text-small font-medium text-foreground">{name}</div>
    <Input aria-label={`${name}: name`} placeholder="Name" />
    <div className="flex gap-2">
      <Button>Save</Button>
      <Button variant="secondary">Cancel</Button>
    </div>
  </div>
);

/** The same form twice. Only the room changes: the text is one size in both. On a phone both are comfortable. */
export const both = () => (
  <div data-sample-lineup className="grid gap-4 max-w-sm">
    <Density value="comfortable">{form("Comfortable")}</Density>
    <Density value="compact">{form("Compact")}</Density>
  </div>
);

/** A compact region inside a comfortable one: a dense list inside a roomy page. */
export const nested = () => (
  <Density value="comfortable">
    <div className="grid gap-3 max-w-sm rounded-lg border border-border bg-surface p-4">
      <div className="text-small font-medium text-foreground">A comfortable card</div>
      <Input aria-label="Title" placeholder="Title" />
      <Density value="compact">
        <div className="grid gap-2 rounded-lg border border-border p-3">
          <div className="text-caption text-muted">A compact region inside it</div>
          <Input aria-label="Filter" placeholder="Filter" />
          <div className="flex gap-2">
            <Button variant="secondary">Apply</Button>
          </div>
        </div>
      </Density>
      <div className="flex gap-2">
        <Button>Save</Button>
      </div>
    </div>
  </Density>
);

/** `asChild` puts the density on your own element, so no wrapper is added. */
export const onYourElement = () => (
  <Density value="compact" asChild>
    <section className="grid gap-2 max-w-sm rounded-lg border border-border bg-surface p-3">
      <Input aria-label="Search" placeholder="Search" />
      <div className="flex gap-2">
        <Button variant="secondary">Search</Button>
      </div>
    </section>
  </Density>
);
