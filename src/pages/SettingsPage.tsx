import { useState, type FormEvent } from "react";
import { Button, Card, CardContent, CardFooter, Field, Input, Switch, useToast } from "@8gn1/ui";
import { isEmail, type Settings } from "../model";
import { Page } from "../parts";
import { useUnsaved } from "../router";
import { useStore } from "../store";

const SWITCHES: { key: keyof Settings; label: string }[] = [
  { key: "emailWhenOnHold", label: "Email me when a customer is put on hold" },
  { key: "weeklySummary", label: "Weekly summary" },
  { key: "sounds", label: "Sounds" },
];

export default function SettingsPage() {
  const { me, updatePerson, settings, setSettings } = useStore();
  const toast = useToast();
  const [name, setName] = useState(me.name);
  const [email, setEmail] = useState(me.email);
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
  const changed = name !== me.name || email !== me.email;
  useUnsaved(changed);

  const save = (event: FormEvent) => {
    event.preventDefault();
    const found = {
      name: name.trim() ? undefined : "Enter your name.",
      email: isEmail(email) ? undefined : "Enter an email address, such as name@example.com.",
    };
    setErrors(found);
    if (found.name || found.email) {
      document.getElementById(found.name ? "my-name" : "my-email")?.focus();
      return;
    }
    updatePerson({ ...me, name: name.trim(), email: email.trim() });
    setName(name.trim());
    setEmail(email.trim());
    toast({ title: "Your details were saved", variant: "ok" });
  };

  return (
    <Page trail={[{ name: "Settings" }]}>
      <section className="flex max-w-2xl flex-col gap-2">
        <h2 className="text-title role-strong">Notifications and sound</h2>
        <Card>
          <CardContent className="pt-3.5">
            <div className="flex flex-col gap-4">
              {SWITCHES.map(({ key, label }) => (
                <div key={key} className="flex items-center justify-between gap-4">
                  <span id={key} className="text-body role-default">
                    {label}
                  </span>
                  <Switch
                    aria-labelledby={key}
                    checked={settings[key]}
                    onCheckedChange={(on) => setSettings((s) => ({ ...s, [key]: on }))}
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="flex max-w-2xl flex-col gap-2">
        <h2 className="text-title role-strong">Your details</h2>
        <Card>
          <form onSubmit={save} noValidate>
            <CardContent className="pt-3.5">
              <div className="flex flex-col gap-4">
              <Field label="Name" htmlFor="my-name" error={errors.name}>
                <Input
                  id="my-name"
                  autoComplete="name"
                  value={name}
                  aria-invalid={errors.name ? true : undefined}
                  onChange={(e) => {
                    setName(e.target.value);
                    setErrors((x) => ({ ...x, name: undefined }));
                  }}
                />
              </Field>
              <Field label="Email" htmlFor="my-email" error={errors.email}>
                <Input
                  id="my-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  aria-invalid={errors.email ? true : undefined}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setErrors((x) => ({ ...x, email: undefined }));
                  }}
                />
              </Field>
              </div>
            </CardContent>
            <CardFooter>
              <Button type="submit" disabled={!changed}>
                Save details
              </Button>
            </CardFooter>
          </form>
        </Card>
      </section>
    </Page>
  );
}
