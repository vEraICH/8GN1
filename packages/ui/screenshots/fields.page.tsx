import * as React from "react";
import { createRoot } from "react-dom/client";
import { Button } from "../src/components/button/button";
import { Density } from "../src/components/density/density";
import { Field, Input, Select } from "../src/components/input/input";

// The page of fields.spec.ts: a select beside an input and a button of each size, and the states of each.
export type Options = { compact?: boolean; words?: string };

function Page({ words = "Agjpqy" }: Options) {
  const choice = <option value="a">{words}</option>;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 8, padding: 8 }}>
      {(["xs", "sm", "md", "lg"] as const).map((size) => (
        <div key={size} data-row={size} style={{ display: "flex", gap: 8 }}>
          <Select size={size} aria-label={`select ${size}`} style={{ width: 120 }}>{choice}</Select>
          <Input size={size} aria-label={`input ${size}`} defaultValue={words} style={{ width: 120 }} />
          <Button size={size}>{size}</Button>
          <Select size={size} aria-label={`select ${size}, invalid`} aria-invalid="true" style={{ width: 120 }}>{choice}</Select>
          <Input size={size} aria-label={`input ${size}, invalid`} aria-invalid="true" defaultValue={words} style={{ width: 120 }} />
        </div>
      ))}
      <Select aria-label="select, said to be valid" aria-invalid="false">{choice}</Select>
      <Select aria-label="select, invalid and disabled" aria-invalid="true" disabled>{choice}</Select>
      <Input aria-label="input, invalid and disabled" aria-invalid="true" disabled defaultValue={words} />
      <Field htmlFor="f" label="Sort" error="Choose an order.">
        <Select id="f" aria-invalid="true">{choice}</Select>
      </Field>
      <Field htmlFor="h" label="Name" hint="As on the door.">
        <Input id="h" />
      </Field>
      <button type="button">Away</button>
    </div>
  );
}

export function draw({ compact, words }: Options = {}) {
  const page = <Page words={words} />;
  createRoot(document.body.appendChild(document.createElement("div"))).render(
    <React.StrictMode>{compact ? <Density value="compact">{page}</Density> : page}</React.StrictMode>,
  );
}
