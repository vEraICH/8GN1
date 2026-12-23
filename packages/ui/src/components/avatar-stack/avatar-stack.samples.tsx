import { AvatarStack, type StackedPerson } from "./avatar-stack";

const people: StackedPerson[] = [
  { id: "1", name: "Robin Stone" },
  { id: "2", name: "Noor Salim" },
  { id: "3", name: "Review agent", kind: "agent" },
  { id: "4", name: "Kit Marlow" },
  { id: "5", name: "Ada Quill" },
  { id: "6", name: "Sam Okoro" },
];

const row = { display: "flex", alignItems: "center", gap: 20 } as const;

/** One, two and three people: everyone fits, so no count is shown. The third is an agent. */
export const few = () => (
  <div style={row}>
    <AvatarStack people={people.slice(0, 1)} />
    <AvatarStack people={people.slice(0, 2)} />
    <AvatarStack people={people.slice(0, 3)} />
  </div>
);

/** Six people: three are shown and the rest become "+3". */
export const overflow = () => <AvatarStack people={people} />;

/** The three sizes. Small is the default. */
export const sizes = () => (
  <div style={row}>
    <AvatarStack people={people} size="sm" />
    <AvatarStack people={people} size="md" />
    <AvatarStack people={people} size="lg" />
  </div>
);

/** `max` changes how many are shown before the count. */
export const max = () => (
  <div style={row}>
    <AvatarStack people={people} size="md" max={2} />
    <AvatarStack people={people} size="md" max={5} />
  </div>
);

/** Next to words that already say who they are, `label` replaces the list of names read to a screen reader. */
export const withLabel = () => (
  <span className="text-sm text-foreground-2" style={{ ...row, gap: 8 }}>
    <AvatarStack people={people} label="6 people are watching" />6 people are watching
  </span>
);
