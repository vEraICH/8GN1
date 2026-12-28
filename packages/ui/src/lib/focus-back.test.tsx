import * as React from "react";
import { act, configure, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "../components/confirm-dialog/confirm-dialog";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "../components/dialog/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../components/dropdown-menu/dropdown-menu";
import { Modal, ModalClose, ModalContent, ModalTitle, ModalTrigger } from "../components/modal/modal";

const named = (name: string) => screen.getByRole("button", { name, hidden: true });
const press = (name: string) => userEvent.click(named(name));
const gone = (name: string) => waitFor(() => expect(screen.queryByRole("dialog", { name })).toBeNull());
/** Everybody had their turn: Radix gives the focus back a moment after the window is gone. */
const settled = () => act(() => new Promise((done) => setTimeout(done, 20)));

type Part = Partial<React.ComponentProps<typeof DialogContent>>;
const KINDS = {
  Dialog: { Root: Dialog, Trigger: DialogTrigger, Content: DialogContent, Title: DialogTitle, Close: DialogClose },
  Modal: { Root: Modal, Trigger: ModalTrigger, Content: ModalContent, Title: ModalTitle, Close: ModalClose },
};

describe.each([true, false])("a window that closes (StrictMode: %s)", (strict) => {
  beforeAll(() => configure({ reactStrictMode: strict }));
  afterAll(() => configure({ reactStrictMode: false }));

  it("a ConfirmDialog that a menu item opened: back to the menu's trigger", async () => {
    const Page = () => {
      const [asks, setAsks] = React.useState(false);
      return (
        <>
          <DropdownMenu>
            <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onSelect={() => setAsks(true)}>Delete</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <ConfirmDialog open={asks} onOpenChange={setAsks} title="Delete it?" description="Gone." confirmLabel="Delete it" cancelLabel="Keep it" onConfirm={() => {}} />
        </>
      );
    };
    render(<Page />);
    await press("Actions");
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await screen.findByRole("dialog", { name: "Delete it?" });
    expect(named("Keep it")).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await gone("Delete it?");
    await waitFor(() => expect(named("Actions")).toHaveFocus());
  });

  it("a ConfirmDialog that a plain button opened: back to that button", async () => {
    const Page = () => {
      const [asks, setAsks] = React.useState(false);
      return (
        <>
          <button onClick={() => setAsks(true)}>Delete</button>
          <ConfirmDialog open={asks} onOpenChange={setAsks} title="Delete it?" description="Gone." confirmLabel="Yes" cancelLabel="Keep it" onConfirm={() => setAsks(false)} />
        </>
      );
    };
    render(<Page />);
    await press("Delete");
    await press("Yes");
    await gone("Delete it?");
    await waitFor(() => expect(named("Delete")).toHaveFocus());
  });

  describe.each(Object.keys(KINDS) as (keyof typeof KINDS)[])("%s", (kind) => {
    const { Root, Trigger, Content, Title, Close } = KINDS[kind];
    /** A window that is opened with `open`, by one of two buttons. */
    const Page = ({ content, children, onClosed, first = true }: { content?: Part; children?: React.ReactNode; onClosed?: () => void; first?: boolean }) => {
      const [open, setOpen] = React.useState(false);
      return (
        <>
          <button>Top</button>
          {first && <button onClick={() => setOpen(true)}>Open</button>}
          <Root open={open} onOpenChange={(next) => { setOpen(next); if (!next) onClosed?.(); }}>
            <Content aria-describedby={undefined} {...content}>
              <Title>Window</Title>
              {children}
              <Close>Close</Close>
            </Content>
          </Root>
        </>
      );
    };

    it("opened with `open`: back to what had the focus", async () => {
      render(<Page />);
      await press("Open");
      await press("Close");
      await gone("Window");
      await waitFor(() => expect(named("Open")).toHaveFocus());
    });

    it("also when a field in it takes the focus by itself", async () => {
      render(<Page><input aria-label="Name" autoFocus /></Page>);
      await press("Open");
      expect(screen.getByLabelText("Name")).toHaveFocus();
      await userEvent.keyboard("{Escape}");
      await gone("Window");
      await waitFor(() => expect(named("Open")).toHaveFocus());
    });

    it("one in the other: each gives it back to where it was opened", async () => {
      const Inner = () => {
        const [asks, setAsks] = React.useState(false);
        return (
          <>
            <button onClick={() => setAsks(true)}>Discard</button>
            <ConfirmDialog open={asks} onOpenChange={setAsks} title="Discard it?" description="Gone." confirmLabel="Yes" cancelLabel="Go on" onConfirm={() => {}} />
          </>
        );
      };
      render(<Page><Inner /></Page>);
      await press("Open");
      await press("Discard");
      await press("Go on");
      await gone("Discard it?");
      await waitFor(() => expect(named("Discard")).toHaveFocus());
      await userEvent.keyboard("{Escape}");
      await gone("Window");
      await waitFor(() => expect(named("Open")).toHaveFocus());
    });

    it("the client prevents it: it is not moved", async () => {
      render(<Page content={{ onCloseAutoFocus: (event) => event.preventDefault() }} />);
      await press("Open");
      await press("Close");
      await gone("Window");
      await settled();
      expect(document.body).toHaveFocus();
    });

    it("the client moves it: it stays there", async () => {
      render(<Page onClosed={() => setTimeout(() => named("Top").focus())} />);
      await press("Open");
      await press("Close");
      await gone("Window");
      await settled();
      expect(named("Top")).toHaveFocus();
    });

    it("what had it is gone: nothing breaks, and nothing else is given the focus", async () => {
      const { rerender } = render(<Page />);
      await press("Open");
      rerender(<Page first={false} />);
      await press("Close");
      await gone("Window");
      await settled();
      expect(document.body).toHaveFocus();
    });

    it("with a trigger of its own it goes to the trigger, also when something else had it before", async () => {
      const top = vi.fn();
      render(
        <>
          <button onFocus={top}>Top</button>
          <Root>
            <Trigger>Own</Trigger>
            <Content aria-describedby={undefined}>
              <Title>Window</Title>
              <Close>Close</Close>
            </Content>
          </Root>
        </>,
      );
      // As Safari does it: a press on a button leaves the focus where it was.
      act(() => named("Top").focus());
      act(() => named("Own").click());
      await press("Close");
      await gone("Window");
      await settled();
      expect(named("Own")).toHaveFocus();
      expect(top).toHaveBeenCalledOnce(); // and not again on the way
    });
  });
});
