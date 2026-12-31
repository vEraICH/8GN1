import {
  AvatarStack, Breadcrumb, Breadcrumbs, Density, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, Field, LoadingBar, Popover, PopoverContent,
  PopoverTrigger, Progress, Radio, RadioGroup, Shell, ShellBar, ShellMain, ShellNav, ShellNavItem, ShellNavSection, TooltipProvider, Workload,
} from "@8gn1/ui";
// A component by its own path, the other way that the package offers.
import { Button } from "@8gn1/ui/components/button";
import { MarkdownEditor } from "@8gn1/plugin-markdown";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import "./app.css";

// A screen a client might write. The address says what a client's app says on <html>: ?dir=rtl&theme=dark.
const said = new URLSearchParams(location.search);
for (const [name, value] of said) document.documentElement.setAttribute(name === "theme" ? "data-theme" : name, value);

const people = [{ name: "Robin Stone" }, { name: "Sam Lee" }, { name: "Ada Park" }];
const Bars = ({ at }: { at: string }) => (
  <div data-at={at} className="w-64">
    <Progress value={25} />
    <Workload percent={40} />
    <LoadingBar />
    <AvatarStack people={people} />
  </div>
);

// ?screen=shell: a frame in place of the screen, for the signs that only a Shell draws. ?part= puts a `dir` around it.
const Frame = () => (
  <div data-at="page" dir={said.get("part") ?? undefined}>
    <TooltipProvider>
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
            <Breadcrumb current>Berths</Breadcrumb>
          </Breadcrumbs>
        </ShellBar>
        <ShellMain>A line.</ShellMain>
      </Shell>
    </TooltipProvider>
  </div>
);

// ?screen=editor: an editor of the plug-in in a Field of the core. The message goes from the one package to the other.
function Writing() {
  const [value, setValue] = useState("");
  return (
    <main data-at="page" className="max-w-md p-4">
      <Field htmlFor="words" label="Words" error="Write something.">
        <MarkdownEditor id="words" aria-label="Words" aria-invalid value={value} onChange={setValue} rows={3} />
      </Field>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  said.get("screen") === "editor" ? <Writing /> : said.get("screen") === "shell" ? <Frame /> : <main className="flex flex-col items-start gap-4 p-4">
    <Bars at="page" />
    <div dir="rtl">
      <Bars at="rtl" />
    </div>
    <div dir="ltr">
      <Bars at="ltr" />
    </div>
    <TooltipProvider>
      <Breadcrumbs>
        <Breadcrumb href="#harbour">Harbour</Breadcrumb>
        <Breadcrumb current>Berths</Breadcrumb>
      </Breadcrumbs>
    </TooltipProvider>
    <div data-at="dark" data-theme="dark" className="bg-background p-2 text-foreground">
      <Button variant="secondary">In the dark</Button>
    </div>
    <Density value="compact">
      <Button variant="secondary">Compact</Button>
    </Density>
    <Density value="comfortable">
      <Button variant="secondary">Comfortable</Button>
    </Density>
    <div className="flex gap-2">
      <Button variant="secondary" pressed>On</Button>
      <Button variant="secondary" pressed={false}>Off</Button>
    </div>
    <Button variant="secondary" className="h-12 w-48 rounded-none px-8">The client's own size</Button>
    <RadioGroup label="Berth" defaultValue="a">
      <Radio value="a" label="North" />
      <Radio value="b" label="South" disabled />
    </RadioGroup>
    <div className="flex gap-2">
      <Popover>
        <PopoverTrigger asChild><Button variant="secondary">Panel</Button></PopoverTrigger>
        <PopoverContent aria-label="About the berth">A line about the berth.</PopoverContent>
      </Popover>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="secondary">Menu</Button></DropdownMenuTrigger>
        <DropdownMenuContent><DropdownMenuItem>Rename</DropdownMenuItem></DropdownMenuContent>
      </DropdownMenu>
      <Dialog>
        <DialogTrigger asChild><Button variant="secondary">Window</Button></DialogTrigger>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader><DialogTitle>Berth plan</DialogTitle></DialogHeader>
          <DialogFooter className="justify-start">
            <Button variant="ghost">Keep</Button>
            <Button className="max-w-40">Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  </main>,
);
