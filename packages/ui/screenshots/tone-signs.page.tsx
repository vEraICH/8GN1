import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { Banner } from "../src/components/banner/banner";
import { Toast, ToastProvider, ToastTitle, ToastViewport } from "../src/components/toast/toast";

// The page of tone-signs.spec.ts: a Banner and a Toast in each tone. Each Toast has a provider and a place of its own,
// in the flow, so that all can be seen at once.
const BANNERS = ["neutral", "success", "warning", "danger", "accent"] as const;
const TOASTS = ["default", "ok", "warn", "danger"] as const;

const Signs = () => (
  <div className="flex max-w-md flex-col gap-3 bg-background p-4">
    {BANNERS.map((tone) => (
      <Banner key={tone} tone={tone} data-banner={tone} title="Berth 4">
        The crane is booked.
      </Banner>
    ))}
    {TOASTS.map((variant) => (
      <ToastProvider key={variant}>
        <Toast variant={variant} duration={Infinity} data-toast={variant}>
          <ToastTitle>Saved</ToastTitle>
        </Toast>
        <ToastViewport popover={undefined} className="static" />
      </ToastProvider>
    ))}
  </div>
);

export function draw() {
  const root = document.body.appendChild(document.createElement("div"));
  flushSync(() => createRoot(root).render(<Signs />));
}
