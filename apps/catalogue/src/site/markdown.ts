// The component that shows Markdown, alone in its file, so that a page which has its words already does not load it.
// It is found by its file, in its own package or in the package of the 0.1 line: the site is the same code for both.
import type { ComponentType } from "react";

const found = import.meta.glob<{ Markdown: ComponentType<{ children: string }> }>(["../../../../packages/plugin-markdown/src/markdown/markdown.tsx", "../../../../packages/ui/src/components/markdown/markdown.tsx"], { eager: true });
const { Markdown } = Object.values(found)[0]!;
export default Markdown;
