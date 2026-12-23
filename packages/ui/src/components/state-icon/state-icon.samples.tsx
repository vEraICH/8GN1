import { StateIcon } from "./state-icon";

const row = { display: "flex", alignItems: "center", gap: 16 } as const;

/** The five categories, in order: backlog, unstarted, started, completed, cancelled. */
export const categories = () => (
  <div style={row}>
    <StateIcon category="backlog" size="lg" />
    <StateIcon category="unstarted" size="lg" />
    <StateIcon category="started" size="lg" />
    <StateIcon category="completed" size="lg" />
    <StateIcon category="cancelled" size="lg" />
  </div>
);

/** The three sizes: small (the default), medium and large. */
export const sizes = () => (
  <div style={row}>
    <StateIcon category="started" size="sm" />
    <StateIcon category="started" size="md" />
    <StateIcon category="started" size="lg" />
  </div>
);

/** `progress` fills the middle of a started icon: a quarter, a half, three quarters. */
export const progress = () => (
  <div style={row}>
    <StateIcon category="started" size="lg" progress={0.25} label="In progress, a quarter done" />
    <StateIcon category="started" size="lg" progress={0.5} label="In progress, half done" />
    <StateIcon category="started" size="lg" progress={0.75} label="In progress, three quarters done" />
  </div>
);

/** A state with its own colour and name. The shape still comes from its category. */
export const ownColour = () => (
  <div style={row}>
    <StateIcon category="started" size="lg" color="#2f7fd1" label="In review" />
    <StateIcon category="started" size="lg" color="#b0569b" label="In testing" />
    <StateIcon category="completed" size="lg" color="#2f7fd1" label="Shipped" />
  </div>
);

/** Next to its name, the usual place for it. The icon is hidden from screen readers here, because the word says it. */
export const withName = () => (
  <span className="text-sm text-foreground" style={{ ...row, gap: 6 }}>
    <StateIcon category="started" aria-hidden /> In progress
  </span>
);
