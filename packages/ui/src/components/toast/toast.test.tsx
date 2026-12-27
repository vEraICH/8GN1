import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Toast, ToastProvider, ToastTitle, ToastViewport } from "./toast";

describe("Toast", () => {
  it("renders an open toast with an ok variant", () => {
    render(
      <ToastProvider>
        <Toast open variant="ok" data-testid="toast">
          <ToastTitle>Moved to In Review</ToastTitle>
        </Toast>
        <ToastViewport />
      </ToastProvider>,
    );
    const root = screen.getByTestId("toast");
    // tone reads through the leading dot, never a side stripe
    expect(root.className).toContain("before:bg-success");
    expect(root.className).not.toContain("border-l-");
    expect(root).toHaveTextContent("Moved to In Review");
  });
});
