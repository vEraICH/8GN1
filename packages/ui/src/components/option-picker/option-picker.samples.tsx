import { OptionPicker } from "./option-picker";

const options = [
  { label: "Ship it this week", detail: "Smaller scope, sooner" },
  { label: "Hold for the next release", detail: "Full scope, two weeks later" },
  { label: "Drop it" },
];
const box = { maxWidth: 420 } as const;

/** Options with a detail line. Tap one, and Confirm and Back appear below the list. */
export const basic = () => (
  <div style={box}>
    <OptionPicker label="What to do with the request" options={options} onConfirm={() => undefined} />
  </div>
);

/** Marks show what an agent recommended, on the option it named. They never select anything. */
export const withMarks = () => (
  <div style={box}>
    <OptionPicker
      label="What to do with the request"
      options={options}
      marks={[
        { index: 0, text: "Builder picks", reason: "It unblocks two other tasks" },
        { index: 1, text: "Reviewer picks", reason: "Less risk of rework", tone: "reviewer" },
      ]}
      onConfirm={() => undefined}
    />
  </div>
);

/** Disabled: the options cannot be tapped. */
export const disabled = () => (
  <div style={box}>
    <OptionPicker label="What to do with the request" options={options} disabled onConfirm={() => undefined} />
  </div>
);
