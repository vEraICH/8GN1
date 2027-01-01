import * as React from "react";
import { Button, Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, Field, Input } from "@8gn1/ui";

export default function App() {
  const [step, setStep] = React.useState(1);
  return (
    <div className="p-4">
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="secondary">Book a berth</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Book a berth</DialogTitle>
          </DialogHeader>
          <div className={step === 1 ? undefined : "hidden"}>
            <DialogBody>
              <Field label="Vessel" htmlFor="vessel">
                <Input id="vessel" />
              </Field>
              <Field label="Length in metres" htmlFor="length">
                <Input id="length" />
              </Field>
            </DialogBody>
          </div>
          <div className={step === 2 ? undefined : "hidden"}>
            <DialogBody>
              <Field label="Who pays" htmlFor="payer">
                <Input id="payer" />
              </Field>
              <Field label="Their reference" htmlFor="reference">
                <Input id="reference" />
              </Field>
            </DialogBody>
          </div>
          <DialogFooter>
            <Button onClick={() => setStep(step === 1 ? 2 : 1)}>{step === 1 ? "Next" : "Back"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
