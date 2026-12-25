import { Button } from "../button/button";
import { Field, Input } from "../input/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./card";

/** All the parts: a header with a title and a description, content, and a footer with actions. */
export const full = () => (
  <Card className="max-w-sm">
    <CardHeader>
      <CardTitle>Harbour redesign</CardTitle>
      <CardDescription>14 tasks, 3 people</CardDescription>
    </CardHeader>
    <CardContent>
      <p className="text-sm text-foreground">Redraw the map, replace the signs and publish the new guide before the season opens.</p>
    </CardContent>
    <CardFooter>
      <Button size="sm">Open</Button>
      <Button size="sm" variant="ghost">
        Archive
      </Button>
    </CardFooter>
  </Card>
);

/** A header only: a title and one line. */
export const headerOnly = () => (
  <Card className="max-w-sm">
    <CardHeader>
      <CardTitle>Notifications</CardTitle>
      <CardDescription>You are told when a task is given to you.</CardDescription>
    </CardHeader>
  </Card>
);

/** Content only, with its own padding, for a card that is not a titled block. */
export const contentOnly = () => (
  <Card className="max-w-sm">
    <CardContent className="pt-3.5">
      <p className="text-sm text-foreground">Nothing is due this week.</p>
    </CardContent>
  </Card>
);

/** A form in a card. The `<form>` goes around the content and the footer, so the button that submits it sits in the footer. */
export const form = () => (
  <Card className="max-w-sm">
    <CardHeader>
      <CardTitle>Contact details</CardTitle>
      <CardDescription>Shown to the people in your team.</CardDescription>
    </CardHeader>
    <form onSubmit={(event) => event.preventDefault()}>
      <CardContent>
        <div className="flex flex-col gap-3">
          <Field htmlFor="card-form-name" label="Name">
            <Input id="card-form-name" defaultValue="Robin Stone" />
          </Field>
          <Field htmlFor="card-form-email" label="Email">
            <Input id="card-form-email" type="email" defaultValue="robin@example.com" />
          </Field>
        </div>
      </CardContent>
      <CardFooter>
        <Button type="submit">Save changes</Button>
        <Button type="button" variant="ghost">
          Cancel
        </Button>
      </CardFooter>
    </form>
  </Card>
);
