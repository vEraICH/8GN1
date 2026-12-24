import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SettingsAction } from "../src/components/settings-action/settings-action";
import { SettingsSwitch } from "../src/components/settings-switch/settings-switch";

describe("SettingsSwitch", () => {
  it("is a switch named by its title, and pressing the words flips it exactly once", async () => {
    const onChange = vi.fn();
    render(<SettingsSwitch title="Baseline" detail="The promise" checked={false} onChange={onChange} />);
    const sw = screen.getByRole("switch", { name: "Baseline" });
    expect(sw).toHaveAttribute("aria-checked", "false");
    await userEvent.click(screen.getByText("The promise"));
    expect(onChange.mock.calls).toEqual([[true]]);
    await userEvent.click(sw);
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("works from the keyboard", async () => {
    const onChange = vi.fn();
    render(<SettingsSwitch title="All links" checked onChange={onChange} />);
    await userEvent.tab();
    expect(screen.getByRole("switch")).toHaveFocus();
    await userEvent.keyboard(" ");
    expect(onChange).toHaveBeenCalledExactlyOnceWith(false);
  });
});

describe("SettingsAction", () => {
  it("is a button that reads its title and detail, and opens on Enter", async () => {
    const onClick = vi.fn();
    render(<SettingsAction title="Schedule…" detail="Propose dates from the estimates" onClick={onClick} />);
    await userEvent.tab();
    expect(screen.getByRole("button", { name: /Schedule….*Propose dates/ })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledOnce();
  });
});
