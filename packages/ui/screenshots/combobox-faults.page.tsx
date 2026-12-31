import * as React from "react";
import { createRoot } from "react-dom/client";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxGroup, ComboboxInput, ComboboxItem, type ComboboxProps } from "../src/components/combobox/combobox";
import { PeopleGroup, PeoplePicker } from "../src/components/people-picker/people-picker";

// The page of combobox-faults.spec.ts: one field in a narrow box, which the test can switch off as an app does.
export interface Case {
  kind: "long" | "several" | "people";
  /** How it is switched off: by its own option, or by a fieldset around it, which tells nobody. */
  by?: "option" | "fieldset";
  multiple?: boolean;
  dir?: "rtl";
}

export interface Owner {
  off: (is: boolean) => void;
  /** What `onOpenChange` was told. */
  told: boolean[];
}

export const LONG = "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogochuchaf";
const THAI = "กรุงเทพมหานครอมรรัตนโกสินทร์มหินทรายุธยามหาดิลกภพนพรัตนราชธานีบูรีรมย์";

function Drawn({ kind, by = "option", multiple, dir }: Case) {
  const [off, setOff] = React.useState(false);
  const owner = React.useRef<Owner>({ off: setOff, told: [] });
  React.useLayoutEffect(() => {
    (window as unknown as { owner: Owner }).owner = Object.assign(owner.current, { off: setOff });
  }, []);
  const root = {
    disabled: by === "option" && off,
    onOpenChange: (open: boolean) => void owner.current.told.push(open),
    multiple: multiple || kind === "several",
    defaultValue: kind === "several" ? ["long", "thai", "a"] : undefined,
  } as ComboboxProps<boolean>;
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
            <ComboboxInput aria-label="Place" />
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
