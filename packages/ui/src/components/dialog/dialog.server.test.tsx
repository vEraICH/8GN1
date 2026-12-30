// @vitest-environment node
import * as React from "react";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { ConfirmDialog } from "../confirm-dialog/confirm-dialog";
import { Dialog, DialogBody, DialogContent, DialogTitle, DialogTrigger } from "./dialog";

it("draws the trigger on a server, open or not, and logs nothing", () => {
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  const page = (open: boolean) =>
    renderToString(
      <React.StrictMode>
        <Dialog defaultOpen={open}>
          <DialogTrigger>Open</DialogTrigger>
          <DialogContent size="lg">
            <DialogTitle>Berth 14</DialogTitle>
            <DialogBody>Depth and light</DialogBody>
          </DialogContent>
        </Dialog>
        <ConfirmDialog open={open} onOpenChange={() => {}} title="Sure?" description="Gone." confirmLabel="Yes" onConfirm={() => {}} />
      </React.StrictMode>,
    );
  expect(page(false)).toContain('aria-expanded="false"');
  expect(page(true)).toContain('aria-expanded="true"');
  expect(page(true)).not.toMatch(/Berth 14|Depth|Sure/); // The window needs a page to stand in.
  expect(errors.mock.calls).toEqual([]);
  vi.restoreAllMocks();
});
