import { AvatarStack, type StackedPerson } from "./avatar-stack";

const people: StackedPerson[] = [
  { id: "1", name: "Robin Stone" },
  { id: "2", name: "Noor Salim" },
  { id: "3", name: "Review agent", kind: "agent" },
  { id: "4", name: "Kit Marlow" },
  { id: "5", name: "Ada Quill" },
  { id: "6", name: "Sam Okoro" },
];

/** One, two and three people: everyone fits, so no count is shown. The third is an agent. */
export const few = () => (
  <div className="flex items-center gap-5">
    <AvatarStack people={people.slice(0, 1)} />
    <AvatarStack people={people.slice(0, 2)} />
    <AvatarStack people={people.slice(0, 3)} />
  </div>
);

/** Six people: three are shown and the rest become "+3". */
export const overflow = () => <AvatarStack people={people} />;

/** The three sizes. Small is the default. */
export const sizes = () => (
  <div data-sample-lineup className="flex items-center gap-5">
    <AvatarStack people={people} size="sm" />
    <AvatarStack people={people} size="md" />
    <AvatarStack people={people} size="lg" />
  </div>
);

/** `max` changes how many are shown before the count. */
export const max = () => (
  // A line-up: one group of people twice, with another `max`, so the same names are in both.
  <div data-sample-lineup className="flex items-center gap-5">
    <AvatarStack people={people} size="md" max={2} />
    <AvatarStack people={people} size="md" max={5} />
  </div>
);

/** Next to words that stand for the group. The empty `label` keeps the stack from being read as well. */
export const withLabel = () => (
  <span className="flex items-center gap-2 text-small role-default">
    <AvatarStack people={people} label="" />6 people are watching
  </span>
);
