import { Placeholder } from "./placeholder";

/**
 * Samples are the one source for the catalogue, the screenshot tests and the docs.
 * Each named export is one sample: a function that returns what to render.
 */
export const basic = () => (
  <Placeholder style={{ display: "inline-block", padding: "8px 12px", border: "1px solid #888", borderRadius: 6 }}>
    Placeholder
  </Placeholder>
);
