import { act, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useMedia } from "./use-phone";

/* Chromium answers anew, but sends no `change`, when the browser's text size changes under an open page. A real browser
   is asked in screenshots/large-phone.spec.ts. */

let answer = false;
const asked = new Set<() => void>();
const media = {
  get matches() {
    return answer;
  },
  addEventListener: (_: string, fn: () => void) => asked.add(fn),
  removeEventListener: (_: string, fn: () => void) => asked.delete(fn),
};
afterEach(() => {
  answer = false;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function Narrow() {
  return <output>{useMedia("(width < 40rem)") ? "narrow" : "wide"}</output>;
}
const drawn = () => {
  vi.stubGlobal("matchMedia", () => media);
  return render(<Narrow />);
};
const says = () => screen.getByRole("status").textContent;

it.each([
  ["the window has the focus again", () => window.dispatchEvent(new Event("focus"))],
  ["the page is seen again", () => document.dispatchEvent(new Event("visibilitychange"))],
  ["the query changes", () => asked.forEach((fn) => fn())],
])("asks again when %s", (_, come) => {
  drawn();
  answer = true;
  expect(says()).toBe("wide");
  act(() => void come());
  expect(says()).toBe("narrow");
});

it("stops asking when it is gone", () => {
  const spies = [vi.spyOn(window, "removeEventListener"), vi.spyOn(document, "removeEventListener")];
  drawn().unmount();
  expect(asked.size).toBe(0);
  expect(spies[0]!.mock.calls.map((call) => call[0])).toContain("focus");
  expect(spies[1]!.mock.calls.map((call) => call[0])).toContain("visibilitychange");
});
