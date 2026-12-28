// @vitest-environment node
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxGroup, ComboboxInput, ComboboxItem } from "./combobox";

it("a server draws the field with the chosen words and without the list, and React has nothing to complain about", () => {
  const said = vi.spyOn(console, "error").mockImplementation(() => {});
  const html = renderToString(
    <Combobox defaultValue="de" name="country" defaultOpen>
      <ComboboxInput aria-label="Country" />
      <ComboboxContent>
        <ComboboxEmpty>None.</ComboboxEmpty>
        <ComboboxItem value="fr">France</ComboboxItem>
        <ComboboxGroup label="Near">
          {["de"].map((code) => (
            <ComboboxItem key={code} value={code}>
              <b>Ger</b>many
            </ComboboxItem>
          ))}
        </ComboboxGroup>
      </ComboboxContent>
    </Combobox>,
  );
  expect(html).toContain('value="Germany"');
  expect(html).toContain('type="hidden" name="country" value="de"');
  expect(html).not.toContain("France");
  expect(said).not.toHaveBeenCalled();
  said.mockRestore();
});

it("with several chosen it draws those it can read, and never a bare value", () => {
  const Wrapped = () => <ComboboxItem value="jp">Japan</ComboboxItem>;
  const html = renderToString(
    <Combobox multiple defaultValue={["fr", "jp"]} name="country">
      <ComboboxInput aria-label="Countries" />
      <ComboboxContent>
        <ComboboxEmpty>None.</ComboboxEmpty>
        <ComboboxItem value="fr">France</ComboboxItem>
        <Wrapped />
      </ComboboxContent>
    </Combobox>,
  );
  expect(html).toContain("Remove France");
  expect(html).not.toContain("Remove jp");
  expect(html.match(/type="hidden"/g)).toHaveLength(2);
});
