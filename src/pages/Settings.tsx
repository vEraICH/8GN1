import { useState, type FormEvent } from "react";
import { Card, CardContent, Field, Input, Switch, useToast } from "@8gn1/ui";
import { PageTitle, TapButton } from "../parts";
import { useApp } from "../store";

const SWITCHES = [
  { key: "emailWhenAssigned", title: "Email me when a task is given to me" },
  { key: "mondaySummary", title: "Send me a summary every Monday" },
  { key: "showDoneInLists", title: "Show done tasks in lists" },
] as const;

const EMAIL = /^\S+@\S+\.\S+$/;

export function Settings() {
  const { settings, setSettings, me, saveProfile } = useApp();
  const toast = useToast();
  const [name, setName] = useState(me.name);
  const [email, setEmail] = useState(me.email);
  const [tried, setTried] = useState(false);
  const nameError = tried && !name.trim() ? "Enter your name." : undefined;
  const emailError = tried && !EMAIL.test(email.trim()) ? "Enter an email address, such as name@example.com." : undefined;

  function save(event: FormEvent) {
    event.preventDefault();
    setTried(true);
    if (!name.trim() || !EMAIL.test(email.trim())) return;
    saveProfile(name.trim(), email.trim());
    toast({ title: "Name and email saved", variant: "ok" });
  }

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageTitle>Settings</PageTitle>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold text-foreground">Notifications and lists</h2>
        <Card>
          <ul className="divide-y divide-border">
            {SWITCHES.map((s) => (
              <li key={s.key} className="flex min-h-12 items-center justify-between gap-3 px-3 py-2">
                <label htmlFor={s.key} className="flex-1 text-sm text-foreground">
                  {s.title}
                </label>
                <Switch
                  id={s.key}
                  label={s.title}
                  checked={settings[s.key]}
                  onCheckedChange={(next) => setSettings((all) => ({ ...all, [s.key]: next }))}
                />
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold text-foreground">Your details</h2>
        <Card>
          <CardContent className="pt-3.5">
            <form onSubmit={save} noValidate className="flex flex-col items-start gap-3">
              <div className="w-full">
                <Field htmlFor="name" label="Name" error={nameError}>
                  <Input
                    id="name"
                    autoComplete="name"
                    value={name}
                    aria-invalid={nameError ? true : undefined}
                    onChange={(e) => setName(e.target.value)}
                  />
                </Field>
              </div>
              <div className="w-full">
                <Field htmlFor="email" label="Email" error={emailError}>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    aria-invalid={emailError ? true : undefined}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </Field>
              </div>
              <TapButton type="submit">Save details</TapButton>
            </form>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
