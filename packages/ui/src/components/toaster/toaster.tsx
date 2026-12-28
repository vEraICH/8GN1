"use client";

import * as React from "react";
import { GoneContext } from "../../lib/toast-frame";
import { Button } from "../button/button";
import { Toast, ToastAction, ToastClose, ToastDescription, ToastProvider, ToastTitle, ToastViewport } from "../toast/toast";

export type ToastVariant = "default" | "ok" | "warn" | "danger";
/** The one thing a toast may offer to do next. A press runs `onClick` and closes the toast. A toast with an action stays
 *  {@link ACTION_TOAST_MS}, so that a person can reach it. */
export type ToastActionInput = { label: string; onClick: () => void };
type ToastInput = { title: string; description?: string; variant?: ToastVariant; action?: ToastActionInput };
type ToastItem = ToastInput & { id: number; open: boolean };

const ToastCtx = React.createContext<(t: ToastInput) => void>(() => {});

/** Shows a toast from anywhere under the provider: `toast({ title: "Project created", variant: "ok" })`.
 *  Outside the provider it does nothing. */
export function useToast(): (t: ToastInput) => void {
  return React.useContext(ToastCtx);
}

/** How long a toast with an action stays. */
export const ACTION_TOAST_MS = 10_000;
/** How many stand in the pile. A `danger` toast is not in it and does not count. */
const MOST = 3;

const without = (items: ToastItem[], id: number) => items.map((item) => (item.id === id ? { ...item, open: false } : item));

/** The toasts of an app. Mount it once, at a level that outlives what fires them: the root layout, above modals and pages. */
export function ToasterProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<ToastItem[]>([]);
  const lastId = React.useRef(0);
  const push = React.useCallback((input: ToastInput) => {
    const id = ++lastId.current;
    setItems((all) => {
      const next = [...all, { ...input, id, open: true }];
      const pile = next.filter((item) => item.open && item.variant !== "danger");
      return pile.length > MOST ? without(next, pile[0]!.id) : next;
    });
  }, []);

  return (
    <ToastCtx.Provider value={push}>
      <ToastProvider>
        {children}
        {items.map((item) => (
          <GoneContext.Provider key={item.id} value={() => setItems((all) => all.filter((one) => one.id !== item.id))}>
            <Toast variant={item.variant} open={item.open} onOpenChange={() => setItems((all) => without(all, item.id))} duration={item.action ? ACTION_TOAST_MS : undefined}>
              <ToastTitle>{item.title}</ToastTitle>
              {item.description ? <ToastDescription>{item.description}</ToastDescription> : null}
              {item.action ? (
                <ToastAction altText={item.action.label} onClick={item.action.onClick}>
                  {item.action.label}
                </ToastAction>
              ) : null}
              <ToastClose asChild>
                <Button variant="ghost" size="sm" iconOnly aria-label="Dismiss">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </Button>
              </ToastClose>
            </Toast>
          </GoneContext.Provider>
        ))}
        <ToastViewport />
      </ToastProvider>
    </ToastCtx.Provider>
  );
}
