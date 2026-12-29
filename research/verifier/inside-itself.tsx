// A function that calls itself on every branch, as one that walks a tree of children does. The reader once followed
// each branch to the full depth, and a file like this took all the memory there is (issue #436). It must be read
// in a moment, and the screen under it must still be judged: one fault is planted.
import * as React from "react";
import { Button } from "@8gn1/ui";

function wordsOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(wordsOf).join("");
  return React.isValidElement<{ children?: React.ReactNode }>(node) ? wordsOf(node.props.children) : "";
}

function wordsFor(value: string, node: React.ReactNode): string | undefined {
  if (Array.isArray(node)) {
    for (const child of node) {
      const words = wordsFor(value, child);
      if (words !== undefined) return words;
    }
    return undefined;
  }
  if (!React.isValidElement<{ value?: string; children?: React.ReactNode }>(node)) return undefined;
  if (node.props.value === value) return wordsOf(node.props.children);
  return wordsFor(value, node.props.children);
}

export function Walked({ value, children }: { value: string; children: React.ReactNode }) {
  const words = wordsFor(value, children) ?? wordsOf(children);
  return (
    <div>
      <p>{words}</p>
      <div>
        <Button>Save</Button>
        <Button>Send</Button> {/* FAULT one-main-action */}
      </div>
      {children}
    </div>
  );
}
