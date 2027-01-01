/* The door for plug-ins, `@8gn1/ui/plugin`: what a plug-in needs to behave like a native part and cannot build from
   the components. It is promised to plug-ins, not to apps, and may change in a minor version. The checker refuses it in
   an app's code. See docs/decisions/0007-native-and-plug-in.md. */
export { area, keepPlaced, type Align, type Place, type Side } from "./lib/place";
export { useClientLayoutEffect } from "./lib/use-client-layout-effect";
export { useDescribedBy } from "./components/input/described-by";
