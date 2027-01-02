import { useState, type FormEvent } from "react";
import { Button, Card, CardContent, CardFooter, CardHeader, CardTitle, Field, Input, Switch, useToast } from "@8gn1/ui";
import { ME, type Settings as Choices } from "../model";
import { useStore } from "../store";

const SWITCHES: { key: keyof Choices; label: string }[] = [
  { key: "emailWhenAssigned", label: "Email me when a task is given to me" },
  { key: "mondaySummary", label: "Send me a summary every Monday" },
  { key: "showDoneInLists", label: "Show done tasks in lists" },
];

export function Settings() {
  const { settings, setSettings, people, updatePerson } = useStore();
  const toast = useToast();
  const me = people.find((p) => p.id === ME)!;
  const [name, setName] = useState(me.name);
  const [email, setEmail] = useState(me.email);
  const [tried, setTried] = useState(false);
  const nameError = name.trim() === "" ? "Enter your name." : undefined;
  const emailError = /^\S+@\S+\.\S+$/.test(email.trim()) ? undefined : "Enter an email address, such as name@example.com.";

  const save = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (nameError || emailError) return;
    updatePerson(ME, { name: name.trim(), email: email.trim() });
    toast({ title: "Your details are saved", variant: "ok" });
  };

  return (
    <div className="flex max-w-xl flex-col gap-4">
      <h2 className="sr-only">Your settings</h2>
      <Card>
        <CardHeader>
          <CardTitle>Preferences</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-5">
            {SWITCHES.map(({ key, label }) => (
              <div key={key} className="flex items-center justify-between gap-4">
                <span id={`setting-${key}`} className="text-body role-default">
                  {label}
                </span>
                <Switch
                  aria-labelledby={`setting-${key}`}
                  checked={settings[key]}
                  onCheckedChange={(on) => setSettings({ [key]: on })}
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your details</CardTitle>
        </CardHeader>
        <form onSubmit={save} noValidate>
          <CardContent>
            <div className="flex flex-col gap-4">
              <Field label="Name" htmlFor="my-name" error={tried ? nameError : undefined}>
                <Input
                  id="my-name"
                  autoComplete="name"
                  aria-invalid={tried && nameError ? true : undefined}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              <Field label="Email" htmlFor="my-email" error={tried ? emailError : undefined}>
                <Input
                  id="my-email"
                  type="email"
                  autoComplete="email"
                  aria-invalid={tried && emailError ? true : undefined}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit">Save details</Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
