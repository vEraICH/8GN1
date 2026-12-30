import { createElement } from "react";
import { render } from "@testing-library/react";
import { beforeAll } from "vitest";

/**
 * Loads the engine of Rich and draws one editor, once, before the tests of the file that calls this. The first time takes
 * seconds on a busy machine. Without this the first test pays for it, inside a wait of one second (#558). The time is
 * given to this step alone: a test that hangs still says so as soon as before.
 */
export const loadEngineFirst = () =>
  beforeAll(async () => {
    const { default: RichEditor, richRoundTrips } = await import("../src/markdown-editor/markdown-editor.rich");
    await richRoundTrips("a");
    let ready = () => {};
    const drawn = new Promise<void>((done) => (ready = done));
    const view = render(createElement(RichEditor, { value: "a", onChange: () => {}, "aria-label": "first", onReady: (handle) => handle && ready() }));
    await drawn;
    view.unmount();
    view.container.remove();
  }, 30_000);
