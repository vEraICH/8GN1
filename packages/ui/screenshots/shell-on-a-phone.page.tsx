import * as React from "react";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import { Button } from "../src/components/button/button";
import { Dialog, DialogContent, type DialogProps, DialogTitle, DialogTrigger } from "../src/components/dialog/dialog";
import { Shell, ShellBar, ShellMain, ShellNav, ShellNavItem, ShellNavSection } from "../src/components/shell/shell";
import { TooltipProvider } from "../src/components/tooltip/tooltip";

// The page of shell-on-a-phone.spec.ts: windows that are opened from a section and from the page.
const Add = ({ name, quiet, ...props }: DialogProps & { name: string; quiet?: boolean }) => (
  <Dialog {...props}>
    <DialogTrigger asChild>
      {/* As an app may: its press goes no further. */}
      <Button variant="ghost" onClick={(event) => void (quiet && event.stopPropagation())}>
        {name}
      </Button>
    </DialogTrigger>
    <DialogContent aria-describedby={undefined}>
      <DialogTitle>{name}</DialogTitle>
      <Button>Fine</Button>
    </DialogContent>
  </Dialog>
);

/** A window with its button in the page, which the key "s" opens from anywhere. */
const Ship = () => {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    const key = (event: KeyboardEvent) => void (event.key === "s" && setOpen(true));
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  return <Add name="Add a ship" open={open} onOpenChange={setOpen} />;
};

/** A window of the app's own: the browser's dialog, which stays in the page when it is shut. Its button may go when it has
 *  been pressed. */
const Own = ({ name, once }: { name: string; once?: boolean }) => {
  const own = React.useRef<HTMLDialogElement>(null);
  const [used, setUsed] = React.useState(false);
  return (
    <>
      {used ? null : (
        <Button
          variant="ghost"
          onClick={() => {
            own.current!.showModal();
            setUsed(!!once);
          }}
        >
          {name}
        </Button>
      )}
      {createPortal(
        <dialog ref={own} aria-label={name}>
          <button type="button">Read</button>
        </dialog>,
        document.body,
      )}
    </>
  );
};

/** As the instructions advise for a place in a section: the window stands outside the navigation, and `open` opens it. It can
 *  put the focus into a frame of the page when it closes: nobody in the page hears of that. */
const Quay = () => {
  const [open, setOpen] = React.useState(false);
  const [away, setAway] = React.useState(false);
  React.useEffect(() => {
    const hear = (event: Event) => {
      setAway(!!(event as CustomEvent).detail);
      setOpen(true);
    };
    document.addEventListener("quay", hear);
    return () => document.removeEventListener("quay", hear);
  }, []);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        aria-describedby={undefined}
        onCloseAutoFocus={(event) => {
          if (!away) return;
          event.preventDefault();
          document.querySelector("iframe")!.contentDocument!.querySelector("button")!.focus();
        }}
      >
        <DialogTitle>Add a quay</DialogTitle>
        <Button>Fine</Button>
      </DialogContent>
    </Dialog>
  );
};

export function draw(frame?: "top") {
  const root = document.body.appendChild(document.createElement("div"));
  createRoot(root).render(
    <TooltipProvider>
      <Shell nav={frame}>
        <ShellNav label="Main">
          <ShellNavItem href="#tasks">Tasks</ShellNavItem>
          <ShellNavSection label="Berths" defaultOpen>
            <ShellNavItem href="#north">North quay</ShellNavItem>
            <Add name="Add a berth" quiet />
            <Own name="Notes" />
            <ShellNavItem asChild>
              <button type="button" onClick={() => document.dispatchEvent(new CustomEvent("quay"))}>
                Add a quay
              </button>
            </ShellNavItem>
          </ShellNavSection>
        </ShellNav>
        <ShellBar>Harbour</ShellBar>
        <ShellMain>
          <Ship />
          <Own name="Once" once />
          <Quay />
          <iframe title="Frame" srcDoc="<button>In the frame</button>" />
        </ShellMain>
      </Shell>
    </TooltipProvider>,
  );
}
