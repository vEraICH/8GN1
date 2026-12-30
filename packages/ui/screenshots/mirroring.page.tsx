import * as React from "react";
import { createRoot } from "react-dom/client";
import { Sparkline } from "../../plugin-chart/src";
import { MarkdownEditor } from "../../plugin-markdown/src";
import { Breadcrumb, Breadcrumbs } from "../src/components/breadcrumbs/breadcrumbs";
import { LoadingBar, Progress, Workload } from "../src/components/progress/progress";
import { Shell, ShellBar, ShellMain, ShellNav, ShellNavItem, ShellNavSection } from "../src/components/shell/shell";
import { TooltipProvider } from "../src/components/tooltip/tooltip";

// The page of mirroring.spec.ts: each drawing of ours that faces the way the text is read.
export interface Page {
  /** A `dir` on a box around the drawings. The page's own is said on `<html>`, by the test. */
  part?: "ltr" | "rtl";
  /** A shell, in place of the flat parts. */
  shell?: boolean;
}

const rows = [{ visits: 1 }, { visits: 3 }, { visits: 2 }];

function Parts() {
  return (
    <div className="flex w-160 max-w-full flex-col items-start gap-4 p-4">
      <Progress value={25} />
      <Workload percent={40} />
      <LoadingBar />
      <Sparkline data={rows} field="visits" label="Visits" />
      <Breadcrumbs>
        <Breadcrumb href="#harbour">Harbour</Breadcrumb>
        <Breadcrumb current>Berths</Breadcrumb>
      </Breadcrumbs>
      <MarkdownEditor aria-label="Note" value="A line." onChange={() => {}} />
    </div>
  );
}

const Frame = () => (
  <Shell>
    <ShellNav label="Main">
      <ShellNavItem href="#tasks">Tasks</ShellNavItem>
      <ShellNavSection label="Projects">
        <ShellNavItem href="#active">Active</ShellNavItem>
        <ShellNavItem href="#archive">Archive</ShellNavItem>
      </ShellNavSection>
    </ShellNav>
    <ShellBar>
      <Breadcrumbs>
        <Breadcrumb href="#harbour">Harbour</Breadcrumb>
        <Breadcrumb current>Berth plan</Breadcrumb>
      </Breadcrumbs>
    </ShellBar>
    <ShellMain>A line.</ShellMain>
  </Shell>
);

export function draw({ part, shell }: Page) {
  const drawn = shell ? <Frame /> : <Parts />;
  createRoot(document.body.appendChild(document.createElement("div"))).render(<TooltipProvider>{part ? <div dir={part}>{drawn}</div> : drawn}</TooltipProvider>);
}
