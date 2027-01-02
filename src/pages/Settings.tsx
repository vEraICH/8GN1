import { useState, type FormEvent } from "react";
import { Button, Card, CardContent, CardFooter, CardHeader, CardTitle, Field, Input, Switch, useToast } from "@8gn1/ui";
import { looksLikeEmail } from "../format";
import { Page } from "../parts";
import { useUnsaved } from "../router";
import { useStore, type Settings as SettingsType } from "../store";

const switches: { key: keyof SettingsType; words: string }[] = [
  { key: "emailWhenOnHold", words: "Email when a customer is put on hold" },
  { key: "weeklySummary", words: "Weekly summary" },
  { key: "sounds", words: "Sounds" },
];

export function Settings() {
  const { me, updateMe, settings, setSettings } = useStore();
  const toast = useToast();
  const [name, setName] = useState(me.name);
  const [email, setEmail] = useState(me.email);
  const [tried, setTried] = useState(false);
  const dirty = name !== me.name || email !== me.email;
  useUnsaved(dirty);

  const nameError = tried && !name.trim() ? "Enter your name." : undefined;
  const emailError = tried && !looksLikeEmail(email) ? "Enter an email address, such as name@example.com." : undefined;

  function save(event: FormEvent) {
    event.preventDefault();
    setTried(true);
    if (!name.trim() || !looksLikeEmail(email)) return;
    updateMe({ name: name.trim(), email: email.trim() });
    setName(name.trim());
    setEmail(email.trim());
    toast({ title: "Your details were saved", variant: "ok" });
  }

  return (
    <Page title="Settings">
      <Card className="w-full max-w-xl">
        <CardHeader>
          <h2 className="text-title role-strong">Notifications and sounds</h2>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col gap-3">
            {switches.map(({ key, words }) => (
              <li key={key} className="flex min-h-11 items-center justify-between gap-4">
                <span id={key}>{words}</span>
                <Switch
                  aria-labelledby={key}
                  checked={settings[key]}
                  onCheckedChange={(next) => setSettings({ ...settings, [key]: next })}
                />
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card className="w-full max-w-xl">
        <form onSubmit={save} noValidate>
          <CardHeader>
            <CardTitle>Your details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-4">
              <Field label="Name" htmlFor="my-name" error={nameError}>
                <Input
                  id="my-name"
                  autoComplete="name"
                  value={name}
                  aria-invalid={nameError ? true : undefined}
                  onChange={(event) => setName(event.target.value)}
                />
              </Field>
              <Field label="Email" htmlFor="my-email" error={emailError}>
                <Input
                  id="my-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  aria-invalid={emailError ? true : undefined}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </Field>
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit">Save details</Button>
            {dirty && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setName(me.name);
                  setEmail(me.email);
                  setTried(false);
                }}
              >
                Cancel
              </Button>
            )}
          </CardFooter>
        </form>
      </Card>
    </Page>
  );
}
