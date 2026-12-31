import { act, render, screen, fireEvent } from "@testing-library/react";
import * as React from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ACTION_TOAST_MS, ToasterProvider, useToast } from "./toaster";

// A caller that fires a toast, through the provider, the hook and the parts.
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

  // It must stay in the page while it leaves, or there is nothing left to move.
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
    vi.useFakeTimers();
    render(
      <ToasterProvider>
        <ActionTrigger onClick={() => {}} />
      </ToasterProvider>,
    );
    fireEvent.click(screen.getByText("with action"));
    fireEvent.click(screen.getByText("plain"));
    const state = (title: string) => screen.queryByText(title)?.closest("[data-8gn1-toast]")?.getAttribute("data-state");
    act(() => vi.advanceTimersByTime(4000));
    expect([state("Plan activated"), state("Plain")]).toEqual(["open", "closed"]);
    act(() => vi.advanceTimersByTime(ACTION_TOAST_MS - 4001));
    expect([state("Plan activated"), state("Plain")]).toEqual(["open", undefined]);
    act(() => vi.advanceTimersByTime(1));
    expect(state("Plan activated")).toBe("closed");
  });
});

describe("ToasterProvider, several", () => {
  let fire: ReturnType<typeof useToast> = () => {};
  const Host = () => {
    fire = useToast();
    return null;
  };
  const show = (...titles: string[]) => act(() => titles.forEach((title) => fire({ title, variant: title.startsWith("Failed") ? "danger" : undefined })));
  const open = () => [...document.querySelectorAll('[data-8gn1-toast][data-state="open"] [data-8gn1-toast-title]')].map((el) => el.textContent);
  afterEach(() => vi.useRealTimers());

  it("keeps at most three beside the failures, and sends the oldest away", () => {
    vi.useFakeTimers();
    render(<ToasterProvider><Host /></ToasterProvider>);
    show("Failed one", "A", "B", "C");
    expect(open()).toEqual(["Failed one", "A", "B", "C"]);
    show("Failed two");
    expect(open()).toEqual(["Failed one", "Failed two", "A", "B", "C"]);
    show("D");
    expect(open()).toEqual(["Failed one", "Failed two", "B", "C", "D"]);
    act(() => vi.advanceTimersByTime(400));
    expect(screen.queryByText("A")).toBeNull();
    show("E", "F");
    expect(open()).toEqual(["Failed one", "Failed two", "D", "E", "F"]);
  });

  it("does not fire outside the provider, and gives no error", () => {
    render(<Host />);
    show("Nobody");
    expect(screen.queryByText("Nobody")).toBeNull();
  });

  it("two providers know nothing of each other, beside or inside one another", () => {
    const Fire = ({ words }: { words: string }) => {
      const toast = useToast();
      return <button onClick={() => toast({ title: words })}>fire {words}</button>;
    };
    render(
      <>
        <ToasterProvider>
          <Fire words="outer" />
          <ToasterProvider>
            <Fire words="inner" />
          </ToasterProvider>
        </ToasterProvider>
        <ToasterProvider>
          <Fire words="beside" />
        </ToasterProvider>
      </>,
    );
    const said = () => [...document.querySelectorAll("[data-8gn1-toast-viewport]")].map((place) => place.textContent);
    const [none, inner, all] = [["", "", ""], ["inner", "", ""], ["inner", "outer", "beside"]];
    expect(said()).toEqual(none);
    fireEvent.click(screen.getByText("fire inner"));
    expect(said()).toEqual(inner);
    fireEvent.click(screen.getByText("fire outer"));
    fireEvent.click(screen.getByText("fire beside"));
    expect(said()).toEqual(all);
    // Each is the newest of its own pile.
    expect(document.querySelector("[data-behind]")).toBeNull();
  });
});

// A server has drawn the page, and the code of a part of it comes later. Until then the part is what the server drew, and
// a person may have written in it. React throws such a part away when a context above it changes (#457).
describe("a part of a page from a server whose code comes late", () => {
  const Field = () => <input aria-label="Note" />;

  async function wake() {
    let come!: () => void;
    const Late = React.lazy(() => new Promise<{ default: typeof Field }>((done) => (come = () => done({ default: Field }))));
    const tree = (Part: React.ComponentType) => (
      <ToasterProvider>
        <Trigger />
        <React.Suspense fallback="Wait">
          <Part />
        </React.Suspense>
      </ToasterProvider>
    );
    const box = document.body.appendChild(document.createElement("div"));
    // What a server writes before the field's own code has anything to do with it.
    box.innerHTML = renderToString(tree(Field));
    const field = box.querySelector("input")!;
    field.value = "written before the code came";
    const faults: unknown[] = [];
    const root = await act(async () => hydrateRoot(box, tree(Late), { onRecoverableError: (fault) => faults.push(fault) }));
    const kept = () => {
      expect(box.querySelector("input")).toBe(field);
      expect(field.value).toBe("written before the code came");
      expect(faults).toEqual([]);
    };
    const end = async () => {
      await act(async () => come());
      kept();
      await act(async () => root.unmount());
      box.remove();
    };
    return { kept, end };
  }

  it("stays while the page wakes up", async () => {
    const page = await wake();
    page.kept();
    await page.end();
  });

  it("stays when the person leaves the window and comes back", async () => {
    const page = await wake();
    await act(async () => void window.dispatchEvent(new Event("blur")));
    await act(async () => void window.dispatchEvent(new Event("focus")));
    page.kept();
    await page.end();
  });

  it("stays when a toast comes and is sent away", async () => {
    const page = await wake();
    await act(async () => void fireEvent.click(screen.getByText("fire")));
    expect(screen.getByText("Work item deleted")).toBeInTheDocument();
    page.kept();
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Dismiss" })));
    page.kept();
    await page.end();
  });
});
