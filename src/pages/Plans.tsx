import { useState } from "react";
import { Button, Card, CardContent, CardFooter, CardHeader, CardTitle, ConfirmDialog, useToast } from "@8gn1/ui";
import data from "../data.json";
import { euro } from "../lib";
import { PageHeader } from "../parts";
import { useStore } from "../store";

export default function Plans() {
  const { planId, setPlanId } = useStore();
  const toast = useToast();
  const current = data.plans.find((p) => p.id === planId)!;
  // The choice stays set while the dialog closes, so its words do not change on the way out.
  const [chosen, setChosen] = useState(current);
  const [open, setOpen] = useState(false);

  return (
    <>
      <PageHeader title="Plans & billing" />
      <p className="text-sm text-foreground-2">
        You are on <strong>{current.name}</strong>, {euro(current.monthlyPrice)} a month.
      </p>
      <h2 className="sr-only">Plans</h2>
      <ul className="grid gap-3 md:grid-cols-3">
        {data.plans.map((plan) => (
          <li key={plan.id} className="flex">
            <Card className="flex w-full flex-col">
              <CardHeader>
                <CardTitle>{plan.name}</CardTitle>
                <p className="text-sm text-foreground">
                  <span className="text-2xl font-semibold tabular-nums">{euro(plan.monthlyPrice)}</span> a month
                </p>
              </CardHeader>
              <CardContent className="flex-1">
                <ul className="list-disc pl-4 text-sm text-foreground-2">
                  {plan.includes.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter>
                {plan.id === planId ? (
                  <p className="text-sm font-semibold text-foreground">✓ Your plan</p>
                ) : (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setChosen(plan);
                      setOpen(true);
                    }}
                  >
                    Change to {plan.name}
                  </Button>
                )}
              </CardFooter>
            </Card>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        destructive={false}
        title={`Change to the ${chosen.name} plan?`}
        description={`The ${chosen.name} plan is ${euro(chosen.monthlyPrice)} a month.`}
        confirmLabel={`Change to ${chosen.name}`}
        onConfirm={() => {
          setPlanId(chosen.id);
          setOpen(false);
          toast({ title: `You are now on ${chosen.name}`, variant: "ok" });
        }}
      />
    </>
  );
}
