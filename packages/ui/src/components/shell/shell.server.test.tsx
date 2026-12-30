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

// A server cannot measure. So the top frame is one row that hides what runs out of it, with the account at its far end.
it("a server draws the top frame as one row, with every place in it once, none of them marked and no More open", () => {
  const said = vi.spyOn(console, "error").mockImplementation(() => {});
  const html = renderToString(
    <TooltipProvider>
      <Shell nav="top">
        <ShellNav label="Main">
          <ShellBrand name="Harbour" />
          {Array.from({ length: 20 }, (_, i) => (
            <ShellNavItem key={i} href={`#${i}`} icon={<svg data-icon="" />}>
              {`Place ${i}`}
            </ShellNavItem>
          ))}
          <ShellNavFooter>Account</ShellNavFooter>
        </ShellNav>
        <ShellBar />
        <ShellMain>Page</ShellMain>
      </Shell>
    </TooltipProvider>,
  );
  expect(html).toContain('data-8gn1-shell="nav=top"');
  const nav = /<nav [^>]*>/.exec(html)![0];
  expect(nav).toContain("overflow-hidden");
  expect(nav).toContain("flex-row");
  expect(nav).not.toContain("data-more");
  expect(html).toContain("sticky end-0");
  expect(html.match(/>Place \d+</g)).toHaveLength(20);
  expect(html).not.toContain("data-8gn1-shell-over=");
  expect(html).not.toContain("data-icon");
  expect(html).not.toContain("data-8gn1-popover-content");
  expect(said).not.toHaveBeenCalled();
});
