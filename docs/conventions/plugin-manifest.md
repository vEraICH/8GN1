# A plug-in's manifest

A plug-in opens itself to the verifier with a manifest: a file named `manifest.json` in the plug-in's folder. The reasons are in [decision 9](../decisions/0009-a-plug-in-opens-itself.md). This page is the format, as the verifier reads it today.

The format is ours to change until other authors write plug-ins. Its number says which one a manifest is written in.

## The file

```json
{
  "format": 1,
  "plugin": "@8gn1/plugin-chart",
  "proven": { "recharts": { "from": "3.11.0", "below": "3.12.0" } },
  "components": {
    "BarChart": { "file": "bar-chart.md", "whole": true }
  },
  "landmarks": [
    { "name": "data-8gn1-chart-mark", "role": "mark" },
    { "address": ".some-private-class text", "role": "axis-label" }
  ],
  "proof": "planted.tsx"
}
```

| Part | What it says |
|---|---|
| `format` | The format's number. The verifier stops on a number it does not read |
| `plugin` | The plug-in's package. What is imported from it is a component the verifier knows |
| `components` | The plug-in's outside: facts about each component, the same facts the table in `research/verifier/table.json` holds for native ones. A name a native component already has is refused |
| `landmarks` | Places inside the plug-in, each with a role. Either a `name`, an attribute the plug-in's own code writes on the element, or an `address`, the third party's own way to find it. One with an address is fragile, and the report says so |
| `proven` | For each package it stands on: the versions its landmarks and planted faults were tested on, `from` one and up to but not `below` another |
| `proof` | The file of planted faults, beside the manifest |

A part the verifier does not know stops it: a misspelt name must not be passed over in silence.

## Roles

`mark`, `axis-label`, `value-label`, `legend-entry`, `title`, `data-table`. Rules are written against roles, never against a library. A new role is added here and in the verifier together.

## Allowed and proven

Which versions a plug-in may be installed with is in its `package.json`, as peer dependencies; npm acts on that. Which versions it was *proven* with is here. The verifier reads the version installed beside the plug-in and says one of three things:

- it is among the proven versions;
- it IS NOT A PROVEN VERSION: the plug-in is still checked, and landmarks may be missing;
- the package is not installed here, so nothing was compared.

When the third party releases, run the proof on the new version and widen `proven` if it holds.

## The proof

A file of planted faults, written as the verifier's own are: `FAULT rule-name` on the line a report must point at, `MAYBE rule-name` where the report must not be certain, and right code that must stay silent. The first three lines are a heading and hold no marks.

On every run the verifier checks that file with nothing but the table and the manifests to go by:

- every marked fault reported and nothing else: **proven**;
- no proof file: **UNPROVEN**, said in every report. The plug-in is still opened and checked;
- a marked fault not reported, or a report on a line not marked: **THE PROOF FAILS**, and the run fails. A manifest whose own proof does not hold claims something false.

## What a report says about a plug-in

```
== Plug-ins
@8gn1/plugin-chart: outside opened, 4 components; 6 landmarks listed, measured on the drawn page from 0.3.0
    proven: 9 planted faults reported, and nothing else
    recharts 3.11.3: among the versions it was proven with (3.11.0 up to 3.12.0)
```

So silence about a plug-in never looks like a pass: the report says how much of it was opened.

## Where the verifier looks

Every folder under `packages/` that holds a `manifest.json`. `--plugins PATH` names another manifest, folder or folder of plug-ins, and may be given more than once. `--no-plugins` reads none.

## Not yet

- Landmarks are listed and counted. They are measured on the drawn page when the verifier ships to clients, in 0.3.0.
- A report on a plug-in's component names the instruction file of the native rule it broke, not the plug-in's own file.
- In a client's project the verifier will look in `node_modules`; today it looks in this repository.
