import { useState, type FormEvent } from "react";
import { Button, Card, CardContent, CardFooter, CardHeader, CardTitle, Field, Input, Switch, useToast } from "@8gn1/ui";
import { useStore } from "./store";

const SWITCHES = [
  { key: "emailWhenAssigned", label: "Email me when a task is given to me" },
  { key: "mondaySummary", label: "Send me a summary every Monday" },
  { key: "showDoneInLists", label: "Show done tasks in lists" },
] as const;

export function Settings() {
  const { settings, setSettings, me, saveMe } = useStore();
  const toast = useToast();
  const [name, setName] = useState(me.name);
  const [email, setEmail] = useState(me.email);
  const [tried, setTried] = useState(false);
  const badName = !name.trim();
  const badEmail = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const save = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (badName || badEmail) return;
    saveMe(name.trim(), email.trim());
    toast({ title: "Your details are saved", description: "They are kept while the app is open.", variant: "ok" });
  };

  return (
    <div className="flex max-w-lg flex-col gap-4">
      <h2 className="sr-only">Your settings</h2>
      <Card>
        <CardHeader>
          <CardTitle>Preferences</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4">
            {SWITCHES.map((s) => (
              <div key={s.key} className="flex items-center justify-between gap-4">
                <span id={s.key} className="text-body role-default">
                  {s.label}
                </span>
                <Switch
                  aria-labelledby={s.key}
                  checked={settings[s.key]}
                  onCheckedChange={(on) => setSettings((now) => ({ ...now, [s.key]: on }))}
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>You</CardTitle>
        </CardHeader>
        <form onSubmit={save} noValidate>
          <CardContent>
            <div className="flex flex-col gap-3">
              <Field label="Name" htmlFor="my-name" error={tried && badName ? "Enter your name." : undefined}>
                <Input id="my-name" autoComplete="name" value={name} aria-invalid={tried && badName} onChange={(e) => setName(e.target.value)} />
              </Field>
              <Field label="Email" htmlFor="my-email" error={tried && badEmail ? "Enter an email address, such as name@example.com." : undefined}>
                <Input id="my-email" type="email" autoComplete="email" value={email} aria-invalid={tried && badEmail} onChange={(e) => setEmail(e.target.value)} />
              </Field>
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit">Save changes</Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
