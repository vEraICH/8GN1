import * as React from "react";
import { Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Checkbox, Field, Input, Select, Textarea, useToast } from "@8gn1/ui";

const berths = ["North quay 2", "North quay 5", "South quay 3", "Fuel dock"];

/** A form: every field has a label, an error says what to do next, and the main action comes first. */
export function NewBooking() {
  const toast = useToast();
  const [boat, setBoat] = React.useState("");
  const [length, setLength] = React.useState("");
  const [tried, setTried] = React.useState(false);

  const boatError = tried && !boat.trim() ? "Enter the boat's name, as it is written on the hull." : undefined;
  const lengthError = tried && !(Number(length) > 0) ? "Enter the length in metres, such as 9.5." : undefined;

  const book = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!boat.trim() || !(Number(length) > 0)) return;
    toast({ title: `${boat.trim()} is booked`, description: "The berth is held from noon on the day it arrives.", variant: "ok" });
    setBoat("");
    setLength("");
    setTried(false);
  };

  return (
    <Card className="mx-auto w-full max-w-lg">
      <form onSubmit={book} noValidate>
        <CardHeader>
          <CardTitle>New booking</CardTitle>
          <CardDescription>A berth is held from noon on the day the boat arrives.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Boat" htmlFor="booking-boat" error={boatError}>
              <Input id="booking-boat" value={boat} onChange={(e) => setBoat(e.target.value)} aria-invalid={boatError ? true : undefined} />
            </Field>
            <Field label="Length, metres" htmlFor="booking-length" error={lengthError}>
              <Input id="booking-length" inputMode="decimal" value={length} onChange={(e) => setLength(e.target.value)} aria-invalid={lengthError ? true : undefined} />
            </Field>
            <Field label="Arrives" htmlFor="booking-arrives">
              <Input id="booking-arrives" type="date" defaultValue="2027-05-14" />
            </Field>
            <Field label="Berth" htmlFor="booking-berth" hint="Only free berths are listed.">
              <Select id="booking-berth">
                {berths.map((berth) => (
                  <option key={berth}>{berth}</option>
                ))}
              </Select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Note for the harbour master" htmlFor="booking-note">
                <Textarea id="booking-note" rows={3} placeholder="Needs shore power, arrives after dark" />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-small text-foreground sm:col-span-2">
              <Checkbox defaultChecked />
              Send the skipper a message when the berth is ready
            </label>
          </div>
        </CardContent>
        <CardFooter>
          <Button type="submit">Book the berth</Button>
          <Button type="reset" variant="secondary" onClick={() => (setBoat(""), setLength(""), setTried(false))}>
            Clear
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
