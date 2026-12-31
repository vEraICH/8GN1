import type { ReactNode } from "react";
import { Button } from "../button/button";
import { Toast, ToastAction, ToastClose, ToastDescription, type ToastProps, ToastProvider, ToastTitle, ToastViewport } from "./toast";

/** In an app there is one viewport, at the bottom right of the window, above everything. These samples set it in the page flow, without the
 *  `popover` attribute that lifts it, and give each toast its own, so that they can be read one under another. */
const InFlow = ({ children, ...toast }: ToastProps & { children: ReactNode }) => (
  <ToastProvider>
    <Toast duration={Infinity} {...toast}>
      {children}
      <ToastClose asChild>
        <Button variant="ghost" size="sm" iconOnly aria-label="Dismiss">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </Button>
      </ToastClose>
    </Toast>
    <ToastViewport popover={undefined} className="static" />
  </ToastProvider>
);

/** The four tones. The dot at the start carries the tone; the words carry the meaning. */
export const tones = () => (
  // A line-up: the four tones, each with a provider of its own, so each brings the same region.
  <div data-sample-lineup className="flex flex-col gap-2.5">
    <InFlow>
      <ToastTitle>Link copied</ToastTitle>
    </InFlow>
    <InFlow variant="ok">
      <ToastTitle>Project created</ToastTitle>
    </InFlow>
    <InFlow variant="warn">
      <ToastTitle>You are offline</ToastTitle>
    </InFlow>
    <InFlow variant="danger">
      <ToastTitle>Could not save</ToastTitle>
    </InFlow>
  </div>
);

/** A title with a second line of detail. */
export const withDescription = () => (
  <InFlow variant="danger">
    <ToastTitle>Could not save</ToastTitle>
    <ToastDescription>The server did not answer. Your changes are still on this page.</ToastDescription>
  </InFlow>
);

/** One action, on the right in the row of the title. Pressing it closes the toast. */
export const withAction = () => (
  <InFlow variant="ok">
    <ToastTitle>Task archived</ToastTitle>
    <ToastDescription>It is out of your lists.</ToastDescription>
    <ToastAction altText="Undo archiving the task">Undo</ToastAction>
  </InFlow>
);

/** A title that is too long to stand beside the action. On a phone the action goes below, at the right. */
export const longTitle = () => (
  <InFlow variant="ok">
    <ToastTitle>The task moved from the plan of this week to the plan of the next</ToastTitle>
    <ToastAction altText="Undo moving the task">Undo</ToastAction>
  </InFlow>
);
