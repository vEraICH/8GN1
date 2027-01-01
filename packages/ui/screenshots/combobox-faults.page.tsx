import * as React from "react";
import { createRoot } from "react-dom/client";
import { Avatar } from "../src/components/avatar/avatar";
import { Badge } from "../src/components/badge/badge";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxGroup, ComboboxInput, ComboboxItem, type ComboboxProps } from "../src/components/combobox/combobox";
import { PeopleGroup, PeoplePicker } from "../src/components/people-picker/people-picker";

// The page of combobox-faults.spec.ts: one field in a narrow box, which the test can switch off as an app does.
export interface Case {
  /** "form": two of one name, in a form that counts what is sent. */
  /** "beside": an avatar beside a long word, and a long word in an element. "short": a short word beside a long text. */
  /** "note": what is typed stands in the words for "nothing matches". */
  kind: "long" | "several" | "people" | "form" | "beside" | "short" | "note";
  /** How it is switched off: by its own option, or by a fieldset around it, which tells nobody. */
  by?: "option" | "fieldset";
  multiple?: boolean;
  dir?: "rtl";
  size?: "xs" | "sm" | "md" | "lg";
  invalid?: boolean;
  optional?: boolean;
}

export interface Owner {
  off: (is: boolean) => void;
  /** What `onOpenChange` was told. */
  told: boolean[];
  /** What the form sent, each time. */
  sent: string[];
}

export const LONG = "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogochuchaf";
const THAI = "กรุงเทพมหานครอมรรัตนโกสินทร์มหินทรายุธยามหาดิลกภพนพรัตนราชธานีบูรีรมย์";

function Drawn({ kind, by = "option", multiple, dir, size, invalid, optional }: Case) {
  const [off, setOff] = React.useState(false);
  const [typed, setTyped] = React.useState("");
  const owner = React.useRef<Owner>({ off: setOff, told: [], sent: [] });
  React.useLayoutEffect(() => {
    (window as unknown as { owner: Owner }).owner = Object.assign(owner.current, { off: setOff });
  }, []);
  const root = {
    disabled: by === "option" && off,
    onOpenChange: (open: boolean) => void owner.current.told.push(open),
    multiple: multiple || kind === "several",
    defaultValue: kind === "several" ? ["long", "thai", "a"] : undefined,
  } as ComboboxProps<boolean>;
  if (kind === "form")
    return (
      <form
        style={{ padding: 16, width: 240 }}
        onSubmit={(event) => {
          event.preventDefault();
          owner.current.sent.push(String(new FormData(event.currentTarget).get("owner") ?? ""));
        }}
      >
        <Combobox name="owner" required={!optional}>
          <ComboboxInput aria-label="Owner" />
          <ComboboxContent>
            <ComboboxEmpty>Nobody.</ComboboxEmpty>
            <ComboboxItem value="1">John Smith</ComboboxItem>
            <ComboboxItem value="2">John Smith</ComboboxItem>
          </ComboboxContent>
        </Combobox>
        <button type="submit">Save</button>
      </form>
    );
  if (kind === "beside")
    return (
      <div style={{ padding: 16, width: 240 }}>
        {/* A list of a client's own that breaks anywhere: the letters of an avatar stay one word in it too. */}
        <p className="wrap-anywhere" style={{ width: 8 }}>
          <Avatar fallback="WM" size="sm" aria-hidden />
        </p>
        <Combobox>
          <ComboboxInput aria-label="Place" />
          <ComboboxContent>
            <ComboboxEmpty>Nobody.</ComboboxEmpty>
            <ComboboxItem value="am">
              <Avatar fallback="AM" size="sm" aria-hidden /> Alex Moreau
            </ComboboxItem>
            <ComboboxItem value="long">
              <Avatar fallback="WM" size="sm" aria-hidden />
              {LONG}
              <Badge>Late</Badge>
            </ComboboxItem>
            <ComboboxItem value="own">
              <span>{LONG}</span>
            </ComboboxItem>
          </ComboboxContent>
        </Combobox>
      </div>
    );
  if (kind === "short" || kind === "note")
    return (
      <div style={{ padding: 16, width: 240 }}>
        <Combobox onInputValueChange={setTyped}>
          <ComboboxInput aria-label="Country" />
          <ComboboxContent>
            <ComboboxEmpty>Nothing is called {typed}.</ComboboxEmpty>
            <ComboboxItem value="de" textValue="Germany">
              Germany <span>the largest economy in Europe, with sixteen states and a long coast</span>
            </ComboboxItem>
          </ComboboxContent>
        </Combobox>
      </div>
    );
  return (
    <div dir={dir} style={{ padding: 16, width: 240 }}>
      <fieldset disabled={by === "fieldset" && off} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
        {kind === "people" ? (
          <PeoplePicker aria-label="Owner" multiple defaultValue={["1"]}>
            <PeopleGroup
              label="This project"
              people={[{ id: "1", name: LONG, detail: `${LONG}@example.com` }, { id: "2", name: "Ann Lee", detail: "a very long description of what this person does all day, and then some more" }]}
            />
          </PeoplePicker>
        ) : (
          <Combobox {...root}>
            <ComboboxInput aria-label="Place" size={size} aria-invalid={invalid} />
            <ComboboxContent>
              <ComboboxEmpty>No place matches.</ComboboxEmpty>
              <ComboboxGroup label={LONG}>
                <ComboboxItem value="long">{LONG}</ComboboxItem>
                <ComboboxItem value="thai">{THAI}</ComboboxItem>
              </ComboboxGroup>
              <ComboboxItem value="a">Accra</ComboboxItem>
            </ComboboxContent>
          </Combobox>
        )}
      </fieldset>
      <p style={{ marginTop: 320 }}>Elsewhere</p>
    </div>
  );
}

export function draw(it: Case) {
  createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <Drawn {...it} />
    </React.StrictMode>,
  );
}
