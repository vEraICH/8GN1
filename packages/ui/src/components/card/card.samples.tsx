import { Button } from "../button/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./card";

const width = { maxWidth: 360 } as const;

/** All the parts: a header with a title and a description, content, and a footer with actions. */
export const full = () => (
  <Card style={width}>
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
  <Card style={width}>
    <CardHeader>
      <CardTitle>Notifications</CardTitle>
      <CardDescription>You are told when a task is given to you.</CardDescription>
    </CardHeader>
  </Card>
);

/** Content only, with its own padding, for a card that is not a titled block. */
export const contentOnly = () => (
  <Card style={width}>
    <CardContent className="pt-3.5">
      <p className="text-sm text-foreground">Nothing is due this week.</p>
    </CardContent>
  </Card>
);
