import { ModeMark } from "./mode-mark";

/** Simple: the top layer drawn full, the lower layers faded, in the muted colour. */
export const simple = () => <ModeMark advanced={false} />;

/** Advanced: all three layers full, in the accent colour. */
export const advanced = () => <ModeMark advanced />;

/** The two side by side. They differ in word, in drawing and in colour, so none of the three has to carry it alone. */
export const both = () => (
  <div style={{ display: "flex", gap: 20 }}>
    <ModeMark advanced={false} />
    <ModeMark advanced />
  </div>
);
