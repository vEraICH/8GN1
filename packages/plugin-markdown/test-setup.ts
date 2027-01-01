import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, expect } from "vitest";

afterEach(() => cleanup());

// A fault that the editor catches, so that the writing goes on, still fails the test that it happens in.
const caught: unknown[][] = [];
const warn = console.warn.bind(console);
console.warn = (...said: unknown[]) => {
  if (String(said[0]).includes("could not be worked out")) caught.push(said);
  warn(...said);
};
afterEach(() => expect(caught.splice(0)).toEqual([]));
