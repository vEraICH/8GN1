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

// The same for a component that draws itself in two places, as a folder that is open or closed does.
function Folder({ folder }: { folder: { id: string; name: string; open: boolean; inside: any[] } }) {
  if (folder.open)
    return (
      <li>
        <b>{folder.name}</b>
        {folder.inside.map((one) => (
          <Folder key={one.id} folder={one} />
        ))}
      </li>
    );
  return <li>{folder.inside && folder.inside.map((one) => <Folder key={one.id} folder={one} />)}</li>;
}

export const Folders = ({ folder }: { folder: any }) => (
  <div>
    <Folder folder={folder} />
    <Button>Save</Button>
    <Button>Send</Button> {/* FAULT one-main-action */}
  </div>
);

// And for functions that call each other.
function left(n: any): any {
  if (n.x) return right(n.l) + right(n.r);
  if (n.y) return right(n.q);
  return right(n.z) ?? right(n.w);
}
function right(n: any): any {
  if (n.x) return left(n.l) + left(n.r);
  if (n.y) return left(n.q);
  return left(n.z) ?? left(n.w);
}
export const Both = ({ n }: { n: any }) => (
  <div>
    <p>{left(n)}</p>
    <Button>Save</Button>
    <Button>Send</Button> {/* FAULT one-main-action */}
  </div>
);
