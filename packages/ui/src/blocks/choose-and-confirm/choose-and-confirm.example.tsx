// A living example of the block "choose and confirm". Read it; do not import it.
// Build your own from the same parts, with your own words and data.
import * as React from "react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardFooter,
  Radio,
  RadioGroup,
} from "@8gn1/ui";

const CHOICES = [
  {
    value: "ship",
    label: "Ship it this week",
    hint: "The reviewer found nothing that blocks it.",
    recommended: true,
  },
  { value: "wait", label: "Wait for the review", hint: "Two more days." },
  { value: "drop", label: "Drop it" },
];

function PlanDecision({
  start = null,
  onConfirm,
}: {
  start?: string | null;
  onConfirm: (value: string) => void | Promise<void>;
}) {
  // The choice lives here. Nothing is sent when it changes.
  const [value, setValue] = React.useState<string | null>(start);
  const [sending, setSending] = React.useState(false);
  const chosen = CHOICES.find((c) => c.value === value);

  async function confirm() {
    if (!chosen) return;
    setSending(true);
    try {
      await onConfirm(chosen.value);
    } finally {
      setSending(false);
    }
  }

  return (
    <Card data-8gn1-block="choose-and-confirm" className="w-80 max-w-full">
      <CardContent className="pt-3.5">
        <RadioGroup
          label="What should happen to this plan?"
          value={value}
          onValueChange={setValue}
          disabled={sending}
        >
          {CHOICES.map((choice) => (
            <Radio
              key={choice.value}
              value={choice.value}
              hint={choice.hint}
              label={
                choice.recommended ? (
                  <span className="inline-flex flex-wrap items-center gap-2">
                    {choice.label} <Badge tone="accent">Recommended</Badge>
                  </span>
                ) : (
                  choice.label
                )
              }
            />
          ))}
        </RadioGroup>
      </CardContent>
      <CardFooter>
        {/* The one press that commits. Its words say what will happen. */}
        <Button disabled={!chosen} loading={sending} onClick={confirm}>
          {chosen ? `Confirm: ${chosen.label}` : "Choose one first"}
        </Button>
      </CardFooter>
    </Card>
  );
}

/** Nothing chosen yet, so nothing can be confirmed. A recommendation is shown, not chosen. */
export const nothingChosen = () => <PlanDecision onConfirm={() => {}} />;

/** One tap chose. A second, separate press confirms. */
export const chosen = () => <PlanDecision start="ship" onConfirm={() => {}} />;
