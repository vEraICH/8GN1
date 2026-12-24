import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ACTION_TOAST_MS, ToasterProvider, useToast } from "./toaster";

// A consumer that fires the same toast the delete flow does (moved here with the
// promotion). Proving it in jsdom confirms the provider + useToast + Radix Toast render end-to-end.
function Trigger() {
  const toast = useToast();
  return (
    <button onClick={() => toast({ title: "Work item deleted", description: "TP-9 was permanently removed.", variant: "ok" })}>
      fire
    </button>
  );
}

describe("ToasterProvider", () => {
  it("renders a toast (title + description) when useToast() fires", () => {
    render(
      <ToasterProvider>
        <Trigger />
      </ToasterProvider>,
    );
    expect(screen.queryByText("Work item deleted")).toBeNull();
    fireEvent.click(screen.getByText("fire"));
    expect(screen.getByText("Work item deleted")).toBeInTheDocument();
    expect(screen.getByText("TP-9 was permanently removed.")).toBeInTheDocument();
  });

  // The structural half of that row: the host used to drop the item from state in the
  // same tick Radix reported closed, so the node was gone before any exit could run and styling
  // data-state="closed" would have animated nothing. These pin the deferral, because "add a CSS
  // transition" is the obvious wrong fix and this is the part that makes it possible at all.
  it("carries the motion hook as a data attribute, not a class", () => {
    render(
      <ToasterProvider>
        <Trigger />
      </ToasterProvider>,
    );
    fireEvent.click(screen.getByText("fire"));
    // A data attribute so a consumer passing className cannot silently drop the entrance and exit.
    expect(document.querySelector("[data-8gn1-toast]")).not.toBeNull();
  });

  it("does NOT unmount the toast in the same tick it is dismissed", () => {
    render(
      <ToasterProvider>
        <Trigger />
      </ToasterProvider>,
    );
    fireEvent.click(screen.getByText("fire"));
    fireEvent.click(screen.getByLabelText("Dismiss"));
    // Still in the tree: the exit transition needs something to animate. Before the exit was owned here this
    // assertion failed — the node was already gone.
    expect(screen.getByText("Work item deleted")).toBeInTheDocument();
  });

  it("unmounts once the exit transition ends", () => {
    render(
      <ToasterProvider>
        <Trigger />
      </ToasterProvider>,
    );
    fireEvent.click(screen.getByText("fire"));
    const node = document.querySelector("[data-8gn1-toast]") as HTMLElement;
    fireEvent.click(screen.getByLabelText("Dismiss"));
    fireEvent.transitionEnd(node);
    expect(screen.queryByText("Work item deleted")).toBeNull();
  });
});

// A toast may carry ONE action. Design System change, so it is pinned here: the
// action renders as a button in existing tokens, runs its handler once, dismisses the toast, and a plain
// toast is exactly what it was.
// CI flake, found on a pull request: every test above ends with a toast mid-exit, so the 400ms exit fallback was still pending when
// the file finished. It then fired after jsdom was torn down, `setItems` reached React with no `window`, and vitest turned that
// unhandled "window is not defined" into a failed job although every test had passed. The fix is that the provider clears its own timers
// when it unmounts; this pins it by counting timers instead of racing the clock.
describe("ToasterProvider — unmount", () => {
  it("leaves no timer behind when it unmounts mid-exit", () => {
    vi.useFakeTimers();
    try {
      const { unmount } = render(
        <ToasterProvider>
          <Trigger />
        </ToasterProvider>,
      );
      fireEvent.click(screen.getByText("fire"));
      fireEvent.click(screen.getByLabelText("Dismiss"));
      expect(vi.getTimerCount()).toBeGreaterThan(0); // the exit fallback is pending
      unmount();
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("an unmounted provider is never updated by a late fallback", () => {
    vi.useFakeTimers();
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const { unmount } = render(
        <ToasterProvider>
          <Trigger />
        </ToasterProvider>,
      );
      fireEvent.click(screen.getByText("fire"));
      fireEvent.click(screen.getByLabelText("Dismiss"));
      unmount();
      vi.advanceTimersByTime(5000);
      expect(errors).not.toHaveBeenCalled();
    } finally {
      errors.mockRestore();
      vi.useRealTimers();
    }
  });
});

describe("ToasterProvider — action", () => {
  function ActionTrigger({ onClick }: { onClick: () => void }) {
    const toast = useToast();
    return (
      <>
        <button onClick={() => toast({ title: "Plan activated", variant: "ok", action: { label: "Use projected dates", onClick } })}>with action</button>
        <button onClick={() => toast({ title: "Plain" })}>plain</button>
      </>
    );
  }

  it("renders the action as a button and runs its handler on click", () => {
    const onClick = vi.fn();
    render(
      <ToasterProvider>
        <ActionTrigger onClick={onClick} />
      </ToasterProvider>,
    );
    fireEvent.click(screen.getByText("with action"));
    const action = screen.getByRole("button", { name: "Use projected dates" });
    expect(action.className).not.toMatch(/border-l-|dashed|stripe|hatch/);
    fireEvent.click(action);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("a toast without an action renders no action button", () => {
    render(
      <ToasterProvider>
        <ActionTrigger onClick={() => {}} />
      </ToasterProvider>,
    );
    fireEvent.click(screen.getByText("plain"));
    expect(screen.getByText("Plain")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Use projected dates" })).toBeNull();
  });

  it("keeps an action toast up longer than a plain one", () => {
    expect(ACTION_TOAST_MS).toBeGreaterThan(4000);
  });
});
