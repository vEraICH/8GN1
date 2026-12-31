// Seven rules of our own, for mistakes that fail silently or that the class-name rules cannot see.
// Each message names the instruction file and the rule number it comes from.
//
// A rule only looks at components imported from this package. Which imports those are is read from the
// same setting the policy uses, `settings.shadcn.componentImports`.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import type { Rule } from "eslint";

// ESLint hands JSX nodes over untyped.
type Node = any;

const DEFAULT_IMPORTS = ["^@8gn1/ui(/|$)"];

/** Local names in this file that are 8GN1 components or hooks: local name → the name it was exported as. */
function ours(context: Rule.RuleContext): Map<string, string> {
  const setting = (context.settings as any)?.shadcn?.componentImports ?? DEFAULT_IMPORTS;
  const patterns = (Array.isArray(setting) ? setting : [setting]).map((p: string) => new RegExp(p));
  const names = new Map<string, string>();
  for (const statement of (context.sourceCode.ast as Node).body) {
    if (statement.type !== "ImportDeclaration" || !patterns.some((p: RegExp) => p.test(statement.source.value))) continue;
    for (const spec of statement.specifiers) {
      if (spec.type === "ImportSpecifier") names.set(spec.local.name, spec.imported.name ?? spec.imported.value);
    }
  }
  return names;
}

const tagName = (element: Node): string | null => (element.openingElement.name.type === "JSXIdentifier" ? element.openingElement.name.name : null);

/** The attribute's node, or undefined. A spread (`{...props}`) could hold anything, so it counts as present. */
function attribute(element: Node, ...names: string[]): Node | undefined {
  return element.openingElement.attributes.find((a: Node) => a.type === "JSXSpreadAttribute" || (a.type === "JSXAttribute" && names.includes(a.name.name)));
}

const literal = (attr: Node): string | null =>
  attr?.type === "JSXAttribute" && attr.value?.type === "Literal" ? String(attr.value.value) : null;

function inside(element: Node, wanted: (name: string) => boolean): boolean {
  const stack = [...element.children];
  while (stack.length > 0) {
    const node = stack.pop();
    if (node.type === "JSXElement") {
      const name = tagName(node);
      if (name && wanted(name)) return true;
      stack.push(...node.children);
    } else if (node.type === "JSXFragment") stack.push(...node.children);
    else if (node.type === "JSXExpressionContainer") stack.push(...jsxIn(node.expression));
  }
  return false;
}

/** JSX elements written directly inside an expression: `{open && <X />}`, `{a ? <X /> : <Y />}`, `{list.map(() => <X />)}`. */
function jsxIn(node: Node, depth = 0): Node[] {
  if (!node || typeof node.type !== "string" || depth > 6) return [];
  if (node.type === "JSXElement" || node.type === "JSXFragment") return [node];
  const found: Node[] = [];
  for (const key of ["left", "right", "consequent", "alternate", "body", "argument", "expression"]) if (node[key] && !Array.isArray(node[key])) found.push(...jsxIn(node[key], depth + 1));
  for (const key of ["arguments", "body"]) if (Array.isArray(node[key])) for (const child of node[key]) found.push(...jsxIn(child, depth + 1));
  return found;
}

const rule = (description: string, create: Rule.RuleModule["create"]): Rule.RuleModule => ({
  meta: { type: "problem", docs: { description }, schema: [] },
  create,
});

/** dialog.md rule 1: a window with no title has no name for a screen reader, and nothing warns. */
const windowTitle = rule("A DialogContent has a DialogTitle.", (context) => {
  const names = ours(context);
  const pairs: Record<string, { title: string; file: string }> = {
    DialogContent: { title: "DialogTitle", file: "dialog" },
  };
  return {
    JSXElement(node: Node) {
      const local = tagName(node);
      const pair = local ? pairs[names.get(local) ?? ""] : undefined;
      if (!pair) return;
      if (inside(node, (name) => names.get(name) === pair.title)) return;
      context.report({
        node: node.openingElement,
        message: `<${local}> has no <${pair.title}> inside it. Every one needs a title: it is what a screen reader announces when the window opens. If the design shows no title, include one and hide it visually (${pair.file}.md, rule 1). If the title is in another component that you render here, disable this rule for this line and say where it is.`,
      });
    },
  };
});

/** button.md rule 2. */
const iconButtonName = rule("An icon-only Button has an aria-label.", (context) => {
  const names = ours(context);
  return {
    JSXElement(node: Node) {
      const local = tagName(node);
      if (!local || names.get(local) !== "Button") return;
      const iconOnly = node.openingElement.attributes.find((a: Node) => a.type === "JSXAttribute" && a.name.name === "iconOnly");
      // `iconOnly` alone or `iconOnly={true}`. `iconOnly={false}` is an ordinary button.
      if (!iconOnly || (iconOnly.value?.type === "JSXExpressionContainer" && iconOnly.value.expression?.value === false)) return;
      if (attribute(node, "aria-label", "aria-labelledby")) return;
      context.report({ node: node.openingElement, message: `An icon-only <${local}> needs an aria-label: it has no text, so the label is its only name (button.md, rule 2).` });
    },
  };
});

/** segmented.md rule 2. */
const segmentedName = rule("A SegmentedControl has an aria-label.", (context) => {
  const names = ours(context);
  return {
    JSXElement(node: Node) {
      const local = tagName(node);
      if (!local || names.get(local) !== "SegmentedControl") return;
      if (attribute(node, "aria-label", "aria-labelledby")) return;
      context.report({ node: node.openingElement, message: `<${local}> needs an aria-label that says what is being chosen, such as "View" (segmented.md, rule 2).` });
    },
  };
});

/** card.md rule 6. */
const noNestedCards = rule("A Card is not placed inside a Card.", (context) => {
  const names = ours(context);
  return {
    JSXElement(node: Node) {
      const local = tagName(node);
      if (!local || names.get(local) !== "Card") return;
      for (let parent = node.parent; parent; parent = parent.parent) {
        if (parent.type !== "JSXElement") continue;
        const outer = tagName(parent);
        if (outer && names.get(outer) === "Card") {
          context.report({ node: node.openingElement, message: `Do not nest cards. Inside a <${outer}>, group with a heading or a divider (card.md, rule 6).` });
          return;
        }
      }
    },
  };
});

/** dropdown-menu.md rule 2. */
const menuItemSelect = rule("A menu item uses onSelect, or onCheckedChange, and not onClick.", (context) => {
  const names = ours(context);
  const items: Record<string, string> = { DropdownMenuItem: "onSelect", DropdownMenuRadioItem: "onSelect", DropdownMenuSwitchItem: "onCheckedChange" };
  return {
    JSXElement(node: Node) {
      const local = tagName(node);
      const instead = local && items[names.get(local) ?? ""];
      if (!instead) return;
      const onClick = node.openingElement.attributes.find((a: Node) => a.type === "JSXAttribute" && a.name.name === "onClick");
      if (!onClick) return;
      context.report({ node: onClick, message: `Use ${instead}, not onClick, on <${local}>. It is called once for a key, the pointer and a touch (dropdown-menu.md, rule 2).` });
    },
  };
});

/**
 * toaster.md rule 7: `useToast` outside a `ToasterProvider` does nothing and gives no error.
 *
 * Whether a provider is above a component when it runs is not something one file shows. What this rule can
 * see: whether `<ToasterProvider` is written anywhere in the project's source. If it is written nowhere, every
 * toast in the project is silent, and that is what it reports. It cannot see a provider that exists but is
 * mounted in the wrong place.
 */
const SKIP = new Set(["node_modules", "dist", "build", "out", "coverage", ".next", ".git", ".turbo", ".cache"]);
const providerSeen = new Map<string, boolean>();

function projectHasProvider(root: string): boolean {
  const cached = providerSeen.get(root);
  if (cached !== undefined) return cached;
  let budget = 5000; // files read at most, so a huge project cannot stall the lint
  const stack = [root];
  let found = false;
  while (stack.length > 0 && !found && budget > 0) {
    const dir = stack.pop()!;
    let entries: string[];
    try {
      entries = readdirSync(dir);
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (SKIP.has(entry) || entry.startsWith(".")) continue;
      const path = join(dir, entry);
      let isDir = false;
      try {
        isDir = statSync(path).isDirectory();
      } catch {
        continue;
      }
      if (isDir) stack.push(path);
      else if (/\.(tsx|jsx)$/.test(entry) && budget-- > 0 && existsSync(path) && readFileSync(path, "utf8").includes("<ToasterProvider")) {
        found = true;
        break;
      }
    }
  }
  // If the budget ran out before every file was read, do not accuse the project.
  const answer = found || budget <= 0;
  providerSeen.set(root, answer);
  return answer;
}

const toastProvider = rule("A project that calls useToast renders a ToasterProvider somewhere.", (context) => {
  const names = ours(context);
  return {
    CallExpression(node: Node) {
      if (node.callee.type !== "Identifier" || names.get(node.callee.name) !== "useToast") return;
      if (context.sourceCode.text.includes("<ToasterProvider")) return;
      if (projectHasProvider(context.cwd)) return;
      context.report({
        node,
        message: `useToast is called, but <ToasterProvider> is not rendered anywhere in this project. Without it a toast does nothing and gives no error. Mount <ToasterProvider> once, around the app (toaster.md, rules 1 and 7).`,
      });
    },
  };
});

/** Decision 7: the door for plug-ins is promised to plug-ins, not to apps, and may change in a minor version. */
const pluginDoor = rule("An app does not import from the door for plug-ins.", (context) => {
  const look = (node: Node) => {
    if (node.source?.value !== "@8gn1/ui/plugin") return;
    context.report({
      node,
      message: `"@8gn1/ui/plugin" is for plug-ins, not for apps: it may change in a minor version. To put a panel beside a control, use Popover (popover.md). In a plug-in of your own, switch this rule off for its files.`,
    });
  };
  return { ImportDeclaration: look, ExportNamedDeclaration: look, ExportAllDeclaration: look, ImportExpression: look };
});

export const rules: Record<string, Rule.RuleModule> = {
  "window-title": windowTitle,
  "icon-button-name": iconButtonName,
  "segmented-name": segmentedName,
  "no-nested-cards": noNestedCards,
  "menu-item-select": menuItemSelect,
  "toast-provider": toastProvider,
  "plugin-door": pluginDoor,
};

/** The ESLint plugin holding the seven rules, used as `8gn1/<rule>`. */
export const plugin = { meta: { name: "@8gn1/ui/lint" }, rules };
