// What `avatar.spec.ts` draws: stacks of every size in both densities, avatars beside a long name, and the three bars.
// Every name is invented.
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { Avatar } from "../src/components/avatar/avatar";
import { AvatarStack, type StackedPerson } from "../src/components/avatar-stack/avatar-stack";
import { LoadingBar, Progress, Workload } from "../src/components/progress/progress";

export const SIZES = ["sm", "md", "lg"] as const;
export const DENSITIES = ["compact", "comfortable"] as const;
export type Dir = "ltr" | "rtl";

const NAMES = ["Robin Stone", "Noor Salim", "Review agent", "Kit Marlow", "Ada Quill", "Sam Okoro"];
const people = (count: number): StackedPerson[] =>
  Array.from({ length: count }, (_, i) => ({ id: String(i), name: NAMES[i % NAMES.length]!, kind: i % NAMES.length === 2 ? "agent" : "human" }));

/** `page` is the direction of the whole page, `part` that of everything drawn in it. */
export function draw({ page = "ltr", part }: { page?: Dir; part?: Dir }) {
  document.documentElement.dir = page;
  const root = createRoot(document.getElementById("root")!);
  flushSync(() =>
    root.render(
      <div dir={part} style={{ display: "grid", gap: 12, padding: 12, justifyItems: "start" }}>
        {DENSITIES.map((density) =>
          SIZES.map((size) => (
            <div key={`${density} ${size}`} data-density={density} data-case={`${density} ${size}`} style={{ display: "flex", gap: 24 }}>
              <span data-is="few">
                <AvatarStack size={size} people={people(6)} />
              </span>
              <span data-is="many">
                <AvatarStack size={size} max={1} people={people(129)} />
              </span>
              <span data-is="row" style={{ display: "flex", gap: 6, width: 160 }}>
                <Avatar size={size} fallback="RS" aria-hidden />
                <span>Robin Stone-Marlow of the northern harbour office</span>
              </span>
              <span data-is="narrow" style={{ display: "flex", gap: 6, width: 160 }}>
                <AvatarStack size={size} people={people(6)} />
                <span>Robin Stone-Marlow of the northern harbour office</span>
              </span>
            </div>
          )),
        )}
        <div data-is="bars" style={{ display: "grid", gap: 12, width: 200, justifySelf: "stretch", maxWidth: 200 }}>
          <Progress value={40} aria-label="Upload" />
          <Workload percent={55} role="img" aria-label="55 percent of capacity" />
          <LoadingBar />
        </div>
      </div>,
    ),
  );
}
