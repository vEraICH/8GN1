import { useState, type FormEvent } from "react";
import { Badge, Button, Card, CardContent, CardFooter, Radio, RadioGroup, useToast } from "@8gn1/ui";
import { money } from "../format";
import { Page } from "../parts";
import { plans, useStore } from "../store";

export function Plans() {
  const { planId, setPlanId } = useStore();
  const toast = useToast();
  const [chosen, setChosen] = useState(planId);
  const current = plans.find((plan) => plan.id === planId)!;
  const next = plans.find((plan) => plan.id === chosen)!;

  function confirm(event: FormEvent) {
    event.preventDefault();
    if (chosen === planId) return;
    setPlanId(chosen);
    toast({ title: `You are now on the ${next.name} plan`, variant: "ok" });
  }

  return (
    <Page title="Plans & billing">
      <p>
        You are on the <strong>{current.name}</strong> plan, at {money(current.monthlyPrice)} a month.
      </p>
      <Card data-8gn1-block="choose-and-confirm" className="w-full max-w-xl">
        <form onSubmit={confirm}>
          <CardContent className="pt-3.5">
            <RadioGroup label="Plan" value={chosen} onValueChange={setChosen}>
              {plans.map((plan) => (
                <Radio
                  key={plan.id}
                  value={plan.id}
                  label={
                    <span className="inline-flex flex-wrap items-center gap-2">
                      {plan.name}, {money(plan.monthlyPrice)} a month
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
            <Button type="submit" disabled={chosen === planId}>
              {chosen === planId ? "Choose another plan" : `Confirm: change to ${next.name}`}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </Page>
  );
}
