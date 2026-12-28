// @vitest-environment node
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { TooltipProvider } from "../tooltip/tooltip";
import { Breadcrumb, Breadcrumbs } from "./breadcrumbs";

it("a server draws the row as it stays, with the middle names behind the dots, and React has nothing to complain about", () => {
  expect(typeof document).toBe("undefined");
  const said = [vi.spyOn(console, "error").mockImplementation(() => {}), vi.spyOn(console, "warn").mockImplementation(() => {})];
  const html = renderToString(
    <TooltipProvider>
      <Breadcrumbs>
        {["Harbour", "Projects", "North basin", "Quay"].map((name) => (
          <Breadcrumb key={name} href={`/${name}`}>
            {name}
          </Breadcrumb>
        ))}
        <Breadcrumb current>March</Breadcrumb>
      </Breadcrumbs>
    </TooltipProvider>,
  );
  expect(html.replace(/<[^>]+>/g, " ").trim().split(/\s+/)).toEqual(["Harbour", "Quay", "March"]);
  expect(html).toContain('aria-label="More places"');
  for (const spy of said) expect(spy.mock.calls).toEqual([]);
  vi.restoreAllMocks();
});
