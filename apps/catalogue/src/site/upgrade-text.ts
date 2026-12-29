// The words of the Upgrade Guide: the steps of every update, then a part for each version. The page and its
// plain-text copy are both made from this.
import { SITE } from "./agent-files";
import { UPDATE, releaseUrl } from "./record";
import words from "./words/upgrade.md?raw";

export const upgradeLede = "How to move to a newer version, and what each one asks of you.";

export const UPGRADE_ASK = `Update @8gn1/ui in this project to the newest version. Read ${SITE}upgrade.md first and follow its steps. Then read the part for each version between the one installed now and the newest. Finish with a report: what you changed, what you checked, and any picture that differs.`;

export interface Step {
  title: string;
  says: string;
  code?: string;
  what?: string;
}

export const STEPS: Step[] = [
  { title: "See which version you have", says: "Then read the part below for every version that came after it.", code: "npm ls @8gn1/ui", what: "the command that shows the version" },
  { title: "Keep a picture of your main screens", says: "In light and in dark. If your tests take them already, you have them." },
  { title: "Install the newest version", says: "With your project's own package manager. In a workspace, update every app that uses it.", code: UPDATE, what: "the update command" },
  { title: "Run your type check, then the checker", says: "The type check finds a name that has gone. The checker finds a rule that you now break. If it has a configuration of its own, name that file.", code: "npx eslint .", what: "the command that runs the checker" },
  { title: "Compare the pictures", says: "A difference that this page does not name may be our mistake. Tell us on GitHub, and install the version you had until it is answered." },
];

export interface Version {
  to: string;
  from: string;
  body: string;
}

/** Newest first, as written. The line under a version's heading is the version before it. */
export const versions: Version[] = words
  .split(/^## /m)
  .slice(1)
  .map((block) => {
    const [to = "", from = "", ...body] = block.split("\n");
    return { to: to.trim(), from: from.trim(), body: body.join("\n").trim() };
  });

export const NEXT = "When the next version is out, its part comes first here: what you must change, with each old name beside the new one.";

export const upgradeText = [
  "## Give this to your agent",
  "",
  "```text",
  UPGRADE_ASK,
  "```",
  "",
  "## Every update",
  "",
  ...STEPS.map((step, i) => `${i + 1}. **${step.title}.** ${step.says}${step.code ? ` \`${step.code}\`` : ""}`),
  "",
  ...versions.flatMap((v) => [`## From ${v.from} to ${v.to}`, "", `[Release notes](${releaseUrl(v.to)})`, "", v.body, ""]),
  "## The next version",
  "",
  NEXT,
].join("\n");
