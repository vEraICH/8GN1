// @vitest-environment node
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { AvatarStack } from "../avatar-stack/avatar-stack";
import { Progress } from "../progress/progress";
import { Avatar } from "./avatar";

it("a server draws the letters and no picture, and React has nothing to complain about", () => {
  expect(typeof document).toBe("undefined");
  const said = [vi.spyOn(console, "error").mockImplementation(() => {}), vi.spyOn(console, "warn").mockImplementation(() => {})];
  const html = renderToString(
    <>
      <Avatar src="/a.png" alt="Robin Stone" fallback="RS" />
      <AvatarStack people={[{ id: "1", name: "Noor Salim", src: "/b.png" }]} />
      <Progress value={40} aria-label="Upload" />
    </>,
  );
  expect(html).not.toContain("<img");
  expect(html).toContain(">RS<");
  expect(html).toContain(">NS<");
  expect(html).toContain('aria-valuenow="40"');
  for (const spy of said) expect(spy.mock.calls).toEqual([]);
  vi.restoreAllMocks();
});
