// The words of the page Checker. How to set it up, run it and break a rule is the package's own text.
// The checks are named by the package's config; what each one finds is said here.
import config from "../../../../packages/ui/src/lint/index.ts?raw";
import { checkYourWork } from "./groups";

export const checkerLede = "One command reports code that breaks a component's rules, and says where to read the rule.";

const FINDS: Record<string, string> = {
  "no-restyle": "A class that changes how a component looks. A class may only say where it sits.",
  "no-raw-colors": "A colour from Tailwind's palette, in place of a name from the theme.",
  "no-arbitrary-values": "A size or a colour written by hand, such as w-[320px].",
  "no-inline-styles": "A style attribute.",
  "no-unknown-classes": "A class that does not exist, such as a misspelt colour. It would do nothing, without a word.",
  "require-static-classes": "A component whose class is put together while the app runs, so nobody can check it.",
  "window-title": "A dialog with no title. A screen reader has nothing to say when it opens.",
  "icon-button-name": "A button that is only an icon and has no name.",
  "segmented-name": "A row of choices that does not say what is being chosen.",
  "no-nested-cards": "A card inside a card.",
  "menu-item-select": "A menu item that listens for a click, and so misses the keyboard.",
  "toast-provider": "A toast in an app that has no place to show one.",
};

/** Every check the package switches on, in its own order. One that has no words here yet still shows its name. */
export const CHECKS = [...config.matchAll(/^\s+"8gn1\/([a-z-]+)": (?:"error"|\[)/gm)].map((m) => ({ name: m[1]!, finds: FINDS[m[1]!] ?? "" }));

const message = /```text\n(.+)\n```/.exec(checkYourWork)?.[1] ?? "";
const parts = /^(.+?): (.+?) \((.+?)\)\. (.+?)\s+(8gn1\/[a-z-]+)$/.exec(message);
/** The example message, cut into the parts a reader needs. Empty when the package words it another way. */
export const MESSAGE = parts
  ? [
      { text: parts[1]!, means: "What broke, and on which component." },
      { text: parts[2]!, means: "What is allowed." },
      { text: parts[3]!, means: "Where the rule is written: the file and the number." },
      { text: parts[4]!, means: "The same in every message: where the files are, and how to break a rule on purpose." },
      { text: parts[5]!, means: "The name of the check." },
    ]
  : [];
export const MESSAGE_WHOLE = message;

export const checkerWords = checkYourWork.replace(/^### /gm, "## ").replace(/^[\s\S]*?(?=^## )/m, "");

export const checkerText = ["## What it checks", "", ...CHECKS.map((c) => `- **\`8gn1/${c.name}\`** ${c.finds}`), "", checkerWords].join("\n");
