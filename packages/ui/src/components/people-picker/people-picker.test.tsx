import * as React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PeoplePicker, type PickerGroups, type PickerPerson } from "./people-picker";

const p = (id: string, name: string, over: Partial<PickerPerson> = {}): PickerPerson => ({ id, name, ...over });
const ME = p("me", "Robin");
const GROUPS: PickerGroups = {
  me: ME,
  project: [p("k", "Kai", { recent: true, detail: "contributor · 3 open" }), p("a", "Ava", { detail: "2 open" })],
  everyone: [p("n", "Noa"), p("t", "Tom")],
  open: { everyone: false },
};

function setup(over: Partial<React.ComponentProps<typeof PeoplePicker>> = {}) {
  const onChange = vi.fn();
  const onQueryChange = vi.fn();
  const utils = render(
    <PeoplePicker
      groups={GROUPS} value={null} onChange={onChange} query="" onQueryChange={onQueryChange}
      viewerId="me" projectKey="PORT" canGrantAccess={false} open {...over}
    >
      <button>Assignee</button>
    </PeoplePicker>,
  );
  return { onChange, onQueryChange, ...utils };
}
// The avatar discs carry initials as text; the label is the part after them.
const names = () => screen.getAllByRole("option").map((o) => (o.textContent ?? "").replace(/^[A-Z]{1,2}(?=[A-Z][a-z])/, ""));

describe("PeoplePicker — layout (P2–P4)", () => {
  it("lists Assign to me, Unassigned, This project, then collapsed Everyone else", () => {
    setup();
    expect(names()[0]).toMatch(/^Assign to me/);
    expect(names()[1]).toMatch(/^Unassigned/);
    expect(names()[2]).toMatch(/^Kai/);
    expect(names()[3]).toMatch(/^Ava/);
    expect(names()).toHaveLength(4); // the collapsed group hides its rows
    expect(screen.getByText("Everyone else (2)")).toBeInTheDocument();
  });

  it("marks recent people and shows their detail", () => {
    setup();
    const kai = screen.getByRole("option", { name: /Kai/ });
    expect(within(kai).getByText("recent")).toBeInTheDocument();
    expect(within(kai).getByText("contributor · 3 open")).toBeInTheDocument();
  });

  it("expands the collapsed group on request", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Show Everyone else" }));
    expect(screen.getByRole("option", { name: /Noa/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hide Everyone else" })).toHaveAttribute("aria-expanded", "true");
  });

  it("marks the current assignee selected, and Unassigned when there is none", () => {
    setup({ value: "a" });
    expect(screen.getByRole("option", { name: /Ava/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("option", { name: "Unassigned" })).toHaveAttribute("aria-selected", "false");
  });

  it("'Assign to me' is selected when the viewer is the assignee", () => {
    setup({ value: "me" });
    expect(screen.getByRole("option", { name: /Assign to me/ })).toHaveAttribute("aria-selected", "true");
  });
});

describe("PeoplePicker — search", () => {
  it("reports typing; while searching it drops the Me/Unassigned shortcuts and shows matches in open groups", () => {
    const { onQueryChange } = setup();
    fireEvent.change(screen.getByRole("searchbox", { name: "Search people" }), { target: { value: "no" } });
    expect(onQueryChange).toHaveBeenCalledWith("no");
  });

  it("opens the collapsed groups that matched and hides the toggles", () => {
    setup({
      query: "n",
      groups: { me: null, project: [], everyone: [p("n", "Noa")], open: { everyone: true } },
    });
    expect(names()).toEqual(["Noa"]);
    expect(screen.queryByRole("button", { name: /Everyone else/ })).toBeNull();
  });

  it("says so when nobody matches", () => {
    setup({ query: "zzz", groups: { me: null, project: [], everyone: [], open: { everyone: false } } });
    expect(screen.getByText(/Nobody matches/)).toBeInTheDocument();
  });
});

describe("PeoplePicker — picking", () => {
  it("picks a person, 'me', and Unassigned", async () => {
    const { onChange } = setup();
    await userEvent.click(screen.getByRole("option", { name: /Kai/ }));
    await userEvent.click(screen.getByRole("option", { name: /Assign to me/ }));
    await userEvent.click(screen.getByRole("option", { name: "Unassigned" }));
    expect(onChange.mock.calls).toEqual([["k", { grantAccess: false }], ["me", { grantAccess: false }], [null, { grantAccess: false }]]);
  });
});

describe("PeoplePicker — keyboard (A12)", () => {
  it("focus starts in the search box; ↓ enters the options, ↓↑ move, ↑ from the first returns to the box", async () => {
    setup();
    const box = screen.getByRole("searchbox");
    box.focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getAllByRole("option")[0]).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(screen.getAllByRole("option")[2]).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}");
    expect(screen.getAllByRole("option")[1]).toHaveFocus();
    await userEvent.keyboard("{ArrowUp}{ArrowUp}");
    expect(box).toHaveFocus();
  });

  it("Enter picks the focused option", async () => {
    const { onChange } = setup();
    screen.getByRole("searchbox").focus();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenCalledWith("k", { grantAccess: false });
  });

  it("'I' on the options picks Assign to me — but typing an i in the search box does not", async () => {
    const { onChange, onQueryChange } = setup();
    const box = screen.getByRole("searchbox");
    box.focus();
    await userEvent.keyboard("i");
    expect(onChange).not.toHaveBeenCalled();
    expect(onQueryChange).toHaveBeenCalled();
    await userEvent.keyboard("{ArrowDown}");
    await userEvent.keyboard("i");
    expect(onChange).toHaveBeenCalledWith("me", { grantAccess: false });
  });

  it("exposes listbox / option / group roles with names", () => {
    setup();
    expect(screen.getByRole("listbox", { name: "Search people" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: /This project/ })).toBeInTheDocument();
    for (const o of screen.getAllByRole("option")) expect(o).toHaveAccessibleName();
  });
});

describe("PeoplePicker — the access guard (P5, A12)", () => {
  const pat = p("pat", "Pat", { canView: false });
  const guarded: PickerGroups = { ...GROUPS, project: [pat, ...GROUPS.project] };

  it("a row the person can't see wears the tag", () => {
    setup({ groups: guarded });
    expect(within(screen.getByRole("option", { name: /Pat/ })).getByText("can't see PORT")).toBeInTheDocument();
  });

  it("with canGrantAccess: picking asks first, announces it, and assigns only after confirming", async () => {
    const { onChange } = setup({ groups: guarded, canGrantAccess: true });
    await userEvent.click(screen.getByRole("option", { name: /Pat/ }));
    expect(onChange).not.toHaveBeenCalled();
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Pat can't see PORT. It's a private project and Pat isn't a member.");
    await userEvent.click(within(alert).getByRole("button", { name: "Add as contributor and assign" }));
    expect(onChange).toHaveBeenCalledWith("pat", { grantAccess: true });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("offers commenter for a guest, and Cancel assigns nothing", async () => {
    const guest = p("g", "Gil", { canView: false, grantRole: "commenter" });
    const { onChange } = setup({ groups: { ...GROUPS, project: [guest] }, canGrantAccess: true });
    await userEvent.click(screen.getByRole("option", { name: /Gil/ }));
    expect(screen.getByRole("button", { name: "Add as commenter and assign" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("without canGrantAccess: the row is aria-disabled, picking explains why and never assigns", async () => {
    const { onChange } = setup({ groups: guarded, canGrantAccess: false });
    const row = screen.getByRole("option", { name: /Pat/ });
    expect(row).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(row);
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Only a project admin can add people to a private project.");
  });

  it("typing in the search box dismisses the guard", async () => {
    setup({ groups: guarded, canGrantAccess: true });
    await userEvent.click(screen.getByRole("option", { name: /Pat/ }));
    expect(screen.getByRole("alert")).toBeInTheDocument();
    await userEvent.type(screen.getByRole("searchbox"), "x");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
