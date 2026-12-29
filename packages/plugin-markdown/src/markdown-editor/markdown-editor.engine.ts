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

/** The names the Rich mode uses, by the part of the engine they are in. */
const CORE = ["Editor", "commandsCtx", "defaultValueCtx", "editorViewCtx", "editorViewOptionsCtx", "parserCtx", "remarkStringifyOptionsCtx", "rootCtx", "serializerCtx"] as const;
const COMMONMARK = [
  "commonmark", "createCodeBlockCommand", "imageAttr", "imageSchema", "insertImageCommand", "insertImageInputRule", "linkAttr", "linkSchema",
  "toggleEmphasisCommand", "toggleInlineCodeCommand", "toggleStrongCommand", "updateImageCommand", "wrapInBlockquoteCommand", "wrapInBulletListCommand",
  "wrapInHeadingCommand", "wrapInOrderedListCommand",
] as const;
const GFM = ["gfm", "insertTableCommand"] as const;
const UTILS = ["$prose", "$remark", "replaceAll"] as const;

/** What the Rich mode uses of `@milkdown/kit`. */
export type Kit = Pick<Core, (typeof CORE)[number]> &
  Pick<Commonmark, (typeof COMMONMARK)[number]> &
  Pick<Gfm, (typeof GFM)[number]> &
  Pick<Utils, (typeof UTILS)[number]> &
  Pick<typeof import("@milkdown/kit/plugin/history"), "history"> &
  Pick<typeof import("@milkdown/kit/prose/history"), "closeHistory"> &
  Pick<typeof import("@milkdown/kit/prose/model"), "Slice"> &
  Pick<typeof import("@milkdown/kit/prose/state"), "Plugin" | "TextSelection">;

/** The named things out of one part. A version of the engine that lacks one does not fit: better to know here than when somebody presses a button. */
function take<Part extends object, Name extends keyof Part>(part: PromiseSettledResult<Part>, names: readonly Name[]): Pick<Part, Name> {
  if (part.status === "rejected") throw part.reason;
  const taken = {} as Pick<Part, Name>;
  for (const name of names) {
    if (part.value[name] === undefined) throw new Error(`it has no "${String(name)}"`);
    taken[name] = part.value[name];
  }
  return taken;
}

async function fetchKit(): Promise<Kit> {
  try {
    const parts = await Promise.allSettled([
      import("@milkdown/kit/core").catch(pass),
      import("@milkdown/kit/preset/commonmark").catch(pass),
      import("@milkdown/kit/preset/gfm").catch(pass),
      import("@milkdown/kit/utils").catch(pass),
      import("@milkdown/kit/plugin/history").catch(pass),
      import("@milkdown/kit/prose/model").catch(pass),
      import("@milkdown/kit/prose/state").catch(pass),
      import("@milkdown/kit/prose/history").catch(pass),
    ]);
    if (noneIsThere(parts)) throw new EngineNotInstalled();
    const [core, commonmark, gfm, utils, history, model, state, undo] = parts;
    return {
      ...take(core, CORE),
      ...take(commonmark, COMMONMARK),
      ...take(gfm, GFM),
      ...take(utils, UTILS),
      ...take(history, ["history"]),
      ...take(model, ["Slice"]),
      ...take(state, ["Plugin", "TextSelection"]),
      ...take(undo, ["closeHistory"]),
    };
  } catch (error) {
    if (error instanceof EngineNotInstalled) throw error;
    throw new Error(`The rich editor's engine, @milkdown/kit, could not be loaded: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
  }
}

/** `@milkdown/kit` is not installed in this project. Nothing is wrong: the editor is then the Markdown mode. */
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

/** Not installed means that no part of the engine is there. When only some are missing, it is there and does not fit. */
export function noneIsThere(parts: readonly PromiseSettledResult<unknown>[]): boolean {
  return parts.every((part) => part.status === "rejected" && isNotInstalled(part.reason));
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
