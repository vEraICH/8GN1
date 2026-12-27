// Takes the place of `react/jsx-runtime` in the trial's own builds, for the page and for the library alike. Every component
// of the library is handed its name as an ordinary attribute, so it lands where a caller's attributes land: on the element
// that takes `...props`, and through `asChild` on the child. This is what stands in for the package writing it by itself.
import * as real from "real-jsx-runtime";

const names = (globalThis.__names ??= new Map());
const write = (type, props) => {
  const found = names.get(type);
  return found ? { ...props, [found.attribute]: found.options.map((o) => [o.name, props?.[o.name] ?? o.default]).filter(([, v]) => v !== undefined).map(([n, v]) => `${n}=${v}`).join(" ") } : props;
};
export const Fragment = real.Fragment;
export const jsx = (type, props, key) => real.jsx(type, write(type, props), key);
export const jsxs = (type, props, key) => real.jsxs(type, write(type, props), key);
