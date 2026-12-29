import * as React from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PHONE_QUERY } from "../../lib/use-phone";
import { ScreenSettings } from "./screen-settings";
import { SettingsSwitch } from "../settings-switch/settings-switch";
import { TooltipProvider } from "../tooltip/tooltip";

function width(phone: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: phone && query === PHONE_QUERY, media: query, addEventListener() {}, removeEventListener() {} }));
}
afterEach(() => vi.unstubAllGlobals());

function Screen() {
  const [open, setOpen] = React.useState(false);
  const [plan, setPlan] = React.useState(false);
  return (
    <TooltipProvider>
      <button type="button">Elsewhere</button>
      <ScreenSettings label="Timeline settings" advanced={plan} open={open} onOpenChange={setOpen} footer={<p>The footer</p>}>
        <SettingsSwitch title="Planning tools" checked={plan} onChange={setPlan} />
      </ScreenSettings>
    </TooltipProvider>
  );
}
const gear = (mode = "Simple") => screen.getByRole("button", { name: `Timeline settings. ${mode} mode` });

describe.each([["desktop", false], ["phone", true]] as const)("ScreenSettings on a %s", (_name, phone) => {
  it("says the screen and the mode, opens from the keyboard, and Escape gives the focus back to the gear", async () => {
    width(phone);
    render(<Screen />);
    expect(gear()).toHaveTextContent("Simple");
    expect(gear()).toHaveAttribute("aria-expanded", "false");
    gear().focus();
    await userEvent.keyboard("{Enter}");
    expect(await screen.findByRole("dialog", { name: "Timeline settings" })).toHaveTextContent("The footer");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(gear()).toHaveFocus());
  });

  it("stays open while a switch is flipped, and the mark follows", async () => {
    width(phone);
    render(<Screen />);
    await userEvent.click(gear());
    await userEvent.click(screen.getByRole("switch", { name: "Planning tools" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Timeline settings. Advanced mode", hidden: true })).toHaveTextContent("Advanced");
  });

  it("an outside press closes it", async () => {
    width(phone);
    render(<Screen />);
    await userEvent.click(gear());
    await screen.findByRole("dialog");
    await userEvent.setup({ pointerEventsCheck: 0 }).click(document.body);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

it("the phone sheet has Done, which closes it and returns the focus", async () => {
  width(true);
  render(<Screen />);
  await userEvent.click(gear());
  await userEvent.click(screen.getByRole("button", { name: "Done" }));
  await waitFor(() => expect(gear()).toHaveFocus());
});

it("hydrates on a phone with no warning: the server draws the desktop form", async () => {
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = renderToString(<Screen />);
  width(true);
  const recoverable = vi.fn();
  const root = await act(async () => hydrateRoot(host, <Screen />, { onRecoverableError: recoverable }));
  expect(recoverable).not.toHaveBeenCalled();
  // This test renders the "server" HTML inside a DOM, so our code takes itself for a browser. React 18 then warns
  // about its layout effects; on a real server, with no DOM, it does not. Every other error still fails.
  const real = errors.mock.calls.filter(([message]) => !String(message).includes("useLayoutEffect does nothing on the server"));
  expect(real).toEqual([]);
  await userEvent.click(gear());
  expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument(); // …and becomes the phone form
  await act(async () => root.unmount());
  host.remove();
  errors.mockRestore();
});
