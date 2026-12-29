// @vitest-environment node
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { Breadcrumb, Breadcrumbs } from "../breadcrumbs/breadcrumbs";
import { TooltipProvider } from "../tooltip/tooltip";
import { Shell, ShellBar, ShellBrand, ShellMain, ShellNav, ShellNavFooter, ShellNavItem } from "./shell";

const draw = (props = {}) =>
  renderToString(
    <TooltipProvider>
      <Shell {...props}>
        <ShellNav label="Main">
          <ShellBrand name="Harbour" />
          <ShellNavItem href="#tasks">Tasks</ShellNavItem>
          <ShellNavFooter>Account</ShellNavFooter>
        </ShellNav>
        <ShellBar>
          <Breadcrumbs>
            <Breadcrumb current>Tasks today</Breadcrumb>
          </Breadcrumbs>
        </ShellBar>
        <ShellMain>Page</ShellMain>
      </Shell>
    </TooltipProvider>,
  );

it("a server draws the whole frame, folded or not as the app says, and React has nothing to complain about", () => {
  expect(typeof document).toBe("undefined");
  const said = vi.spyOn(console, "error").mockImplementation(() => {});
  expect(draw()).toContain('data-nav-folded="auto"');
  expect(draw({ defaultNavFolded: true })).toContain('data-nav-folded="true"');
  expect(draw({ navFolded: false })).toContain('data-nav-folded="false"');
  const html = draw();
  expect(html.match(/<h1[^>]*>[^<]*/g)?.map((h1) => h1.replace(/<[^>]*>/, ""))).toEqual(["Tasks today"]);
  // The navigation is in the page once, in a dialog that is not open.
  expect(html.match(/<nav aria-label="Main"/g)).toHaveLength(1);
  expect(html).toMatch(/<dialog role="presentation"[^>]*style="display:contents"/);
  expect(html).not.toMatch(/<dialog[^>]* open/);
  // The link past the navigation works before any code has run.
  expect(/<main id="([^"]+)" tabindex="-1"/i.exec(html)?.[1]).toBe(/<a href="#([^"]+)"/.exec(html)?.[1]);
  expect(said).not.toHaveBeenCalled();
  said.mockRestore();
});
