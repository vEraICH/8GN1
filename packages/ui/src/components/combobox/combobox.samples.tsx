import { Avatar } from "../avatar/avatar";
import { Field } from "../input/input";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxGroup, ComboboxInput, ComboboxItem, ComboboxLoading } from "./combobox";

const countries = [
  ["at", "Austria"],
  ["be", "Belgium"],
  ["br", "Brazil"],
  ["ci", "Côte d’Ivoire"],
  ["dk", "Denmark"],
  ["fi", "Finland"],
  ["fr", "France"],
  ["de", "Germany"],
  ["in", "India"],
  ["jp", "Japan"],
  ["ke", "Kenya"],
  ["mx", "Mexico"],
  ["pt", "Portugal"],
  ["th", "Thailand"],
  ["gb", "United Kingdom"],
  ["vn", "Vietnam"],
] as const;

const Countries = () => (
  <ComboboxContent>
    <ComboboxEmpty>No country matches.</ComboboxEmpty>
    {countries.map(([code, name]) => (
      <ComboboxItem key={code} value={code}>
        {name}
      </ComboboxItem>
    ))}
  </ComboboxContent>
);

/** One choice from a long list. Press the field, or type a few letters of the name. */
export const basic = () => (
  <div className="max-w-xs">
    <Field label="Country" htmlFor="basic-country">
      <Combobox defaultValue="fr">
        <ComboboxInput id="basic-country" placeholder="Choose a country" data-sample-trigger="click" />
        <Countries />
      </Combobox>
    </Field>
  </div>
);

/** Items under headings, with more in them than words. `textValue` is what is searched and shown in the field. */
export const groups = () => (
  <div className="max-w-xs">
    <Field label="Reviewer" htmlFor="groups-reviewer">
      <Combobox name="reviewer">
        <ComboboxInput id="groups-reviewer" placeholder="Choose a person" data-sample-trigger="click" />
        <ComboboxContent>
          <ComboboxEmpty>Nobody has that name.</ComboboxEmpty>
          <ComboboxGroup label="This project">
            <ComboboxItem value="robin" textValue="Robin Stone">
              <Avatar fallback="RS" size="sm" aria-hidden /> Robin Stone
            </ComboboxItem>
            <ComboboxItem value="sam" textValue="Sam Okafor">
              <Avatar fallback="SO" size="sm" aria-hidden /> Sam Okafor
            </ComboboxItem>
          </ComboboxGroup>
          <ComboboxGroup label="Everyone else">
            <ComboboxItem value="kim" textValue="Kim Larsen">
              <Avatar fallback="KL" size="sm" aria-hidden /> Kim Larsen
            </ComboboxItem>
            <ComboboxItem value="alex" textValue="Alex Moreau" disabled>
              <Avatar fallback="AM" size="sm" aria-hidden /> Alex Moreau
            </ComboboxItem>
          </ComboboxGroup>
        </ComboboxContent>
      </Combobox>
    </Field>
  </div>
);

/** Typed words that match nothing. */
export const empty = () => (
  <div className="max-w-xs">
    <Field label="Country" htmlFor="empty-country">
      <Combobox inputValue="Atlantis">
        <ComboboxInput id="empty-country" data-sample-trigger="click" />
        <Countries />
      </Combobox>
    </Field>
  </div>
);

/** While a search on a server runs: `filter={false}`, and the words that say so. */
export const loading = () => (
  <div className="min-h-32 max-w-xs">
    <Field label="Customer" htmlFor="loading-customer">
      <Combobox inputValue="har" filter={false} defaultOpen>
        <ComboboxInput id="loading-customer" />
        <ComboboxContent>
          <ComboboxLoading>Searching customers</ComboboxLoading>
          <ComboboxEmpty>No customer matches.</ComboboxEmpty>
        </ComboboxContent>
      </Combobox>
    </Field>
  </div>
);

/** The four heights of every control. */
export const sizes = () => (
  <div className="flex max-w-xs flex-col gap-3" data-sample-lineup>
    {(["xs", "sm", "md", "lg"] as const).map((size) => (
      <Combobox key={size} defaultValue="jp">
        <ComboboxInput size={size} aria-label={`Country, ${size}`} />
        <Countries />
      </Combobox>
    ))}
  </div>
);

/** Several choices. Each stands in the field and has a button that removes it. */
export const several = () => (
  <div className="max-w-xs">
    <Field label="Countries we ship to" htmlFor="several-countries">
      <Combobox multiple defaultValue={["fr", "de"]} name="countries">
        <ComboboxInput id="several-countries" placeholder="Choose countries" data-sample-trigger="click" />
        <Countries />
      </Combobox>
    </Field>
  </div>
);

/** Several, in the four heights: empty, on one line, and on more. */
export const severalSizes = () => (
  <div className="flex max-w-xs flex-col gap-3" data-sample-lineup>
    {(["xs", "sm", "md", "lg"] as const).map((size) => (
      <div key={size} className="flex flex-col gap-1.5">
        {[[], ["jp"], ["ci", "gb", "jp", "th", "vn"]].map((chosen) => (
          <Combobox key={chosen.length} multiple defaultValue={chosen}>
            <ComboboxInput size={size} aria-label={`Countries, ${size}, ${chosen.length}`} placeholder="Choose countries" />
            <Countries />
          </Combobox>
        ))}
      </div>
    ))}
  </div>
);

/** Several, disabled and with an error. */
export const severalStates = () => (
  <div className="flex max-w-xs flex-col gap-3">
    <Field label="Countries of the contract" htmlFor="several-disabled" hint="Set by the contract">
      <Combobox multiple defaultValue={["de", "at"]} disabled>
        <ComboboxInput id="several-disabled" />
        <Countries />
      </Combobox>
    </Field>
    <Field label="Countries of delivery" htmlFor="several-invalid" error="Take Brazil out: we do not ship there">
      <Combobox multiple defaultValue={["br", "fr"]}>
        <ComboboxInput id="several-invalid" aria-invalid />
        <Countries />
      </Combobox>
    </Field>
  </div>
);

/** Nothing chosen, disabled, and with an error. */
export const states = () => (
  <div className="flex max-w-xs flex-col gap-3">
    <Field label="Country" htmlFor="states-empty">
      <Combobox>
        <ComboboxInput id="states-empty" placeholder="Choose a country" />
        <Countries />
      </Combobox>
    </Field>
    <Field label="Country of the account" htmlFor="states-disabled" hint="Set by the contract">
      <Combobox defaultValue="de" disabled>
        <ComboboxInput id="states-disabled" />
        <Countries />
      </Combobox>
    </Field>
    <Field label="Country of delivery" htmlFor="states-invalid" error="Choose a country">
      <Combobox required>
        <ComboboxInput id="states-invalid" placeholder="Choose a country" aria-invalid />
        <Countries />
      </Combobox>
    </Field>
  </div>
);
