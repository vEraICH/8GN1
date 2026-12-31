import { useState } from "react";
import { Badge, Button, Card, CardContent, CardFooter, Radio, RadioGroup, useToast } from "@8gn1/ui";
import { money, PLANS } from "../model";
import { Page } from "../parts";
import { useStore } from "../store";

export default function Plans() {
  const { planId, setPlanId } = useStore();
  const toast = useToast();
  const [chosen, setChosen] = useState(planId);
  const current = PLANS.find((p) => p.id === planId)!;
  const next = PLANS.find((p) => p.id === chosen)!;
  const changed = chosen !== planId;

  return (
    <Page trail={[{ name: "Plans & billing" }]}>
      <h2 className="text-title role-strong">
        You are on {current.name}, {money(current.monthlyPrice)} a month
      </h2>
      {/* The "choose and confirm" block. */}
      <Card data-8gn1-block="choose-and-confirm" className="max-w-2xl">
        <CardContent className="pt-3.5">
          <RadioGroup label="Plan" value={chosen} onValueChange={setChosen}>
            {PLANS.map((plan) => (
              <Radio
                key={plan.id}
                value={plan.id}
                label={
                  <span className="inline-flex flex-wrap items-center gap-2">
                    {plan.name}: {money(plan.monthlyPrice)} a month
                    {plan.id === planId && <Badge tone="accent">Current plan</Badge>}
                  </span>
                }
                hint={plan.includes.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              />
            ))}
          </RadioGroup>
        </CardContent>
        <CardFooter>
          <Button
            disabled={!changed}
            onClick={() => {
              setPlanId(chosen);
              toast({ title: `Plan changed to ${next.name}`, variant: "ok" });
            }}
          >
            {changed ? `Confirm: change to ${next.name}` : "Choose another plan"}
          </Button>
          {changed && (
            <Button variant="ghost" onClick={() => setChosen(planId)}>
              Keep {current.name}
            </Button>
          )}
        </CardFooter>
      </Card>
    </Page>
  );
}
