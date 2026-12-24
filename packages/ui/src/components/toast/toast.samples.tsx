import { Toast, ToastAction, ToastClose, ToastDescription, ToastProvider, ToastTitle, ToastViewport } from "./toast";

/** In an app the viewport is fixed to the bottom right of the window. These samples set it in the page flow, so they can sit one under another. */
const inFlow = "static";
const stay = { open: true, duration: Infinity } as const;

/** The four tones. The dot at the start carries the tone; the words carry the meaning. */
export const tones = () => (
  <ToastProvider>
    <Toast {...stay}>
      <ToastTitle>Link copied</ToastTitle>
    </Toast>
    <Toast {...stay} variant="ok">
      <ToastTitle>Project created</ToastTitle>
    </Toast>
    <Toast {...stay} variant="warn">
      <ToastTitle>You are offline</ToastTitle>
    </Toast>
    <Toast {...stay} variant="danger">
      <ToastTitle>Could not save</ToastTitle>
    </Toast>
    <ToastViewport className={inFlow} />
  </ToastProvider>
);

/** A title with a second line of detail. */
export const withDescription = () => (
  <ToastProvider>
    <Toast {...stay} variant="danger">
      <ToastTitle>Could not save</ToastTitle>
      <ToastDescription>The server did not answer. Your changes are still on this page.</ToastDescription>
    </Toast>
    <ToastViewport className={inFlow} />
  </ToastProvider>
);

/** One action. Pressing it closes the toast. */
export const withAction = () => (
  <ToastProvider>
    <Toast {...stay} variant="ok">
      <ToastTitle>Task archived</ToastTitle>
      <ToastDescription>It is out of your lists.</ToastDescription>
      <ToastAction altText="Undo archiving the task">Undo</ToastAction>
    </Toast>
    <ToastViewport className={inFlow} />
  </ToastProvider>
);

/** A close button, placed by the sample in the top right corner. */
export const withClose = () => (
  <ToastProvider>
    <Toast {...stay}>
      <ToastTitle>Export is ready</ToastTitle>
      <ToastDescription>The file is in your downloads.</ToastDescription>
      <ToastClose aria-label="Dismiss" className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded text-muted hover:bg-hover hover:text-foreground">
        <svg viewBox="0 0 24 24" fill="none" className="h-3 w-3" aria-hidden>
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </ToastClose>
    </Toast>
    <ToastViewport className={inFlow} />
  </ToastProvider>
);
