import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import * as icons from "./markdown-editor.icons";

it.each(Object.entries(icons))("%s is drawn without an arc, so that every machine draws the same", (_, Icon) => {
  const path = renderToStaticMarkup(<Icon />).match(/ d="([^"]+)"/)![1];
  expect(path).not.toMatch(/a/i);
});
