import type * as React from "react";
import { Button } from "../button/button";
import { Field, Input } from "../input/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./card";

// The icons beside the numbers. A screen reader passes them by: the words beside them say what is counted.
const TasksIcon = () => (
  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <path d="m8.5 12 2.5 2.5 4.5-5" />
  </svg>
);
const PeopleIcon = () => (
  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="9" cy="8" r="3.5" />
    <path d="M3 20a6 6 0 0 1 12 0M16 4.8a3.5 3.5 0 0 1 0 6.4M17.5 14.5A6 6 0 0 1 21 20" />
  </svg>
);

/** A number with its icon. The number is seen; a screen reader hears it with the word for what it counts. */
const Count = ({ icon, count, of }: { icon: React.ReactNode; count: number; of: string }) => (
  <span className="inline-flex items-center gap-1">
    {icon}
    <span aria-hidden="true">{count}</span>
    <span className="sr-only">
      {count} {of}
    </span>
  </span>
);

/** All the parts: a header with a title and a description, content, and a footer with actions. */
export const full = () => (
  <Card className="max-w-sm">
    <CardHeader>
      <CardTitle>Harbour redesign</CardTitle>
      <CardDescription>
        <span className="flex flex-wrap gap-3">
          <Count icon={<TasksIcon />} count={14} of="tasks" />
          <Count icon={<PeopleIcon />} count={3} of="people" />
        </span>
      </CardDescription>
    </CardHeader>
    <CardContent>
      <p className="text-body role-default">Redraw the map, replace the signs and publish the new guide before the season opens.</p>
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
      <p className="text-body role-default">Nothing is due this week.</p>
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
