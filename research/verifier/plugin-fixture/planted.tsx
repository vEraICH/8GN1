// The planted faults of a plug-in made up for the verifier's own tests. It stands for any plug-in: the verifier knows
// nothing of it but what its manifest says. FAULT marks the line a report must point at; the rest must stay silent.
// See docs/decisions/0009-a-plug-in-opens-itself.md.
import { Dial } from "@fixture/plugin-gauge";

export const named = () => <Dial aria-label="Speed" value={3} />;
export const nameless = () => <Dial value={3} />; // FAULT bar-has-name
