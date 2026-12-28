/**
 * The engine of the Rich mode, `@milkdown/kit`. A client may leave it out: it is an optional peer dependency. So this is the ONLY file that imports it (the
 * others import its types), it does so when an editor first opens, and it can say "not installed" and "did not load" apart.
 *
 * Every import is a dynamic one, inside a `try` and with a `catch` of its own. That is how a client's build tool is told that the package may be missing: a plain
 * `import … from "@milkdown/kit/core"` stops the build of a client that has not installed it (tried with Vite, webpack and esbuild).
 */

/** Passes the failure on. esbuild takes a `.catch` on the import, and webpack the `try` around it, as "this may be missing". */
const pass = (error: unknown): never => {
  throw error;
};

type Core = typeof import("@milkdown/kit/core");
type Commonmark = typeof import("@milkdown/kit/preset/commonmark");
type Gfm = typeof import("@milkdown/kit/preset/gfm");
type Utils = typeof import("@milkdown/kit/utils");

/** What the Rich mode uses of `@milkdown/kit`. */
export type Kit = Pick<Core, "Editor" | "commandsCtx" | "defaultValueCtx" | "editorViewCtx" | "editorViewOptionsCtx"
  | "parserCtx" | "remarkStringifyOptionsCtx" | "rootCtx" | "serializerCtx"> &
  Pick<Commonmark, "commonmark" | "createCodeBlockCommand" | "imageAttr" | "imageSchema" | "insertImageCommand"
  | "insertImageInputRule" | "linkAttr" | "linkSchema" | "toggleEmphasisCommand" | "toggleInlineCodeCommand" | "toggleStrongCommand"
  | "updateImageCommand" | "wrapInBlockquoteCommand" | "wrapInBulletListCommand" | "wrapInHeadingCommand" | "wrapInOrderedListCommand"> &
  Pick<Gfm, "gfm" | "insertTableCommand"> &
  Pick<Utils, "$prose" | "$remark" | "replaceAll"> &
  Pick<typeof import("@milkdown/kit/plugin/history"), "history"> &
  Pick<typeof import("@milkdown/kit/prose/model"), "Slice"> &
  Pick<typeof import("@milkdown/kit/prose/state"), "Plugin">;

async function fetchKit(): Promise<Kit> {
  try {
    const [core, commonmark, gfm, utils, history, model, state] = await Promise.all([
      import("@milkdown/kit/core").catch(pass),
      import("@milkdown/kit/preset/commonmark").catch(pass),
      import("@milkdown/kit/preset/gfm").catch(pass),
      import("@milkdown/kit/utils").catch(pass),
      import("@milkdown/kit/plugin/history").catch(pass),
      import("@milkdown/kit/prose/model").catch(pass),
      import("@milkdown/kit/prose/state").catch(pass),
    ]);
    // `Kit` says which names are used. Two of the parts export some other names twice, for different things.
    return { ...core, ...commonmark, ...utils, gfm: gfm.gfm, insertTableCommand: gfm.insertTableCommand, history: history.history, Slice: model.Slice, Plugin: state.Plugin };
  } catch (error) {
    throw isNotInstalled(error) ? new EngineNotInstalled() : error;
  }
}

/** `@milkdown/kit` is not installed in this project. Nothing is wrong: the editor then has Write and Preview. */
export class EngineNotInstalled extends Error {
  constructor() {
    super("@milkdown/kit is not installed, so there is no rich editor.");
    this.name = "EngineNotInstalled";
  }
}

/** Every build tool, browser and Node names a package it cannot find by the package's name. A file that did not arrive is named by its address, or not at all. */
export function isNotInstalled(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return message.includes("@milkdown/kit") && !message.includes("://");
}

let kit: Promise<Kit> | undefined;

/** The engine, fetched once. After a failure the next call tries again. */
export function loadKit(): Promise<Kit> {
  kit ??= fetchKit().catch((error: unknown) => {
    kit = undefined;
    throw error;
  });
  return kit;
}
