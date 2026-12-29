import { useState, type FormEvent } from "react";
import { Button, Card, CardContent, CardFooter, CardHeader, CardTitle, Field, Input, Switch, useToast } from "@8gn1/ui";
import { looksLikeEmail } from "../lib";
import { PageHeader } from "../parts";
import { useUnsavedChanges } from "../router";
import { useStore, type Settings as SettingsValues } from "../store";

const SWITCHES: [keyof SettingsValues, string][] = [
  ["emailWhenOnHold", "Email when a customer is put on hold"],
  ["weeklySummary", "Weekly summary"],
  ["sounds", "Sounds"],
];

export default function Settings() {
  const { settings, setSettings, me, saveMe } = useStore();
  const toast = useToast();
  const [name, setName] = useState(me.name);
  const [email, setEmail] = useState(me.email);
  const [tried, setTried] = useState(false);
  const changed = name !== me.name || email !== me.email;
  useUnsavedChanges(changed);

  const nameError = tried && !name.trim() ? "Enter your name." : "";
  const emailError = tried && !looksLikeEmail(email.trim()) ? "Enter an email address, such as name@example.com." : "";

  function submit(e: FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!name.trim() || !looksLikeEmail(email.trim())) {
      document.getElementById(name.trim() ? "my-email" : "my-name")?.focus();
      return;
    }
    saveMe(name.trim(), email.trim());
    setName(name.trim());
    setEmail(email.trim());
    setTried(false);
    toast({ title: "Your details are saved", variant: "ok" });
  }

  return (
    <>
      <PageHeader title="Settings" />
      <div className="flex max-w-xl flex-col gap-3">
        <h2 className="sr-only">Notifications and your details</h2>
        <Card>
          <CardHeader>
            <CardTitle>Notifications and sound</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-3">
              {SWITCHES.map(([key, label]) => (
                <div key={key} className="flex items-center justify-between gap-3">
                  <span id={key} className="text-sm text-foreground">
                    {label}
                  </span>
                  <Switch
                    aria-labelledby={key}
                    checked={settings[key]}
                    onCheckedChange={(on) => setSettings({ ...settings, [key]: on })}
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <form onSubmit={submit} noValidate>
          <Card>
            <CardHeader>
              <CardTitle>Your details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-3">
              <Field htmlFor="my-name" label="Name" error={nameError}>
                <Input
                  id="my-name"
                  autoComplete="name"
                  value={name}
                  aria-invalid={nameError ? true : undefined}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              <Field htmlFor="my-email" label="Email" error={emailError}>
                <Input
                  id="my-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  aria-invalid={emailError ? true : undefined}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>
              </div>
            </CardContent>
            <CardFooter>
              <div className="flex gap-2">
                <Button type="submit">Save</Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={!changed}
                  onClick={() => {
                    setName(me.name);
                    setEmail(me.email);
                    setTried(false);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </CardFooter>
          </Card>
        </form>
      </div>
    </>
  );
}
