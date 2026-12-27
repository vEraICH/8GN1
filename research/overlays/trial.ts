// Switches for the trial, from the address: `noAnchor` acts as a browser without anchor positioning, `manual` as one that
// closes nothing by itself, which is what an iPhone before iOS 18.3 does with a tap outside.
const q = typeof location === "undefined" ? new URLSearchParams() : new URLSearchParams(location.search);
export const trial = { noAnchor: q.has("noAnchor"), manual: q.has("manual") };
