// Breaks the composition of a block on purpose, and holds right blocks that must stay silent.
// Each fault is marked FAULT, on the line the report should point at; MAYBE marks a report that must not be certain.
// The block is "choose-and-confirm": packages/ui/src/blocks/choose-and-confirm/choose-and-confirm.composition.json.
import * as React from "react";
import { Badge, Button, Radio, RadioGroup } from "@8gn1/ui";
import { load, type Person } from "./elsewhere";

// ---- Right, and silent.
export const right = () => (
  <div data-8gn1-block="choose-and-confirm">
    <RadioGroup label="Plan">
      <Radio value="a" label={<span>Ship <Badge tone="accent">Recommended</Badge></span>} />
      <Radio value="b" label="Wait" />
    </RadioGroup>
    <Button>Confirm</Button>
    <Button variant="ghost">Not now</Button>
  </div>
);
export function RightFromAList() {
  const [people, setPeople] = React.useState<Person[]>([]);
  React.useEffect(() => load(setPeople), []);
  return (
    <div data-8gn1-block="choose-and-confirm">
      <RadioGroup label="Owner">{people.map((p) => <Radio key={p.id} value={p.id} label={p.name} />)}</RadioGroup>
      <Button>Confirm</Button>
    </div>
  );
}
// One choice is always there and one comes by a condition: it may be two, so nothing is said.
export const oneAndPerhapsOne = ({ later }: { later: boolean }) => (
  <div data-8gn1-block="choose-and-confirm">
    <RadioGroup label="When">
      <Radio value="now" label="Now" />
      {later && <Radio value="later" label="Later" />}
    </RadioGroup>
    <Button>Confirm</Button>
  </div>
);
// A radio group and a button with no block named are nobody's business here.
export const notABlock = () => (
  <div>
    <Button>Go</Button>
    <RadioGroup label="Plan"><Radio value="a" label="Ship" /></RadioGroup>
  </div>
);

// ---- Faults.
export const noSuchBlock = () => <div data-8gn1-block="choose-and-hope"><Button>Confirm</Button></div>; // FAULT block-composition
export const twoGroups = () => (
  <div data-8gn1-block="choose-and-confirm">
    <RadioGroup label="Plan"><Radio value="a" label="Ship" /><Radio value="b" label="Wait" /></RadioGroup>
    <RadioGroup label="When"><Radio value="a" label="Now" /><Radio value="b" label="Later" /></RadioGroup> {/* FAULT block-composition */}
    <Button>Confirm</Button>
  </div>
);
export const noMainButton = () => (
  <div data-8gn1-block="choose-and-confirm"> {/* FAULT block-composition */}
    <RadioGroup label="Plan"><Radio value="a" label="Ship" /><Radio value="b" label="Wait" /></RadioGroup>
    <Button variant="secondary">Confirm</Button>
  </div>
);
export const noGroup = () => (
  <div data-8gn1-block="choose-and-confirm"> {/* FAULT block-composition */}
    <Button>Confirm</Button>
  </div>
);
export const buttonFirst = () => (
  <div data-8gn1-block="choose-and-confirm">
    <Button>Confirm</Button> {/* FAULT block-composition */}
    <RadioGroup label="Plan"><Radio value="a" label="Ship" /><Radio value="b" label="Wait" /></RadioGroup>
  </div>
);
export const aChoiceThatActs = () => (
  <div data-8gn1-block="choose-and-confirm">
    <RadioGroup label="Plan">
      <Radio value="a" label="Ship" />
      <Radio value="b" label="Wait" />
      <Button variant="ghost">Drop it now</Button> {/* FAULT block-composition */}
    </RadioGroup>
    <Button>Confirm</Button>
  </div>
);
export const oneChoice = () => (
  <div data-8gn1-block="choose-and-confirm">
    <RadioGroup label="Plan"><Radio value="a" label="Ship" /></RadioGroup> {/* FAULT block-composition */}
    <Button>Confirm</Button>
  </div>
);
export const tooManyChoices = () => (
  <div data-8gn1-block="choose-and-confirm">
    <RadioGroup label="Day"> {/* FAULT block-composition */}
      <Radio value="1" label="Mon" /><Radio value="2" label="Tue" /><Radio value="3" label="Wed" /><Radio value="4" label="Thu" />
      <Radio value="5" label="Fri" /><Radio value="6" label="Sat" /><Radio value="7" label="Sun" />
    </RadioGroup>
    <Button>Confirm</Button>
  </div>
);
// Which kind of button it is depends on a value the code does not settle.
export const maybeMain = ({ quiet }: { quiet: boolean }) => (
  <div data-8gn1-block="choose-and-confirm">
    <RadioGroup label="Plan"><Radio value="a" label="Ship" /><Radio value="b" label="Wait" /></RadioGroup>
    <Button variant={quiet ? "ghost" : "primary"}>Confirm</Button>
  </div>
);
