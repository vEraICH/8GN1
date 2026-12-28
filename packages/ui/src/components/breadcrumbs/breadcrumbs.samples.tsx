import * as React from "react";
import { TooltipProvider } from "../tooltip/tooltip";
import { Breadcrumb, Breadcrumbs } from "./breadcrumbs";

// In an app, TooltipProvider is mounted once near the top.

/** Where a page lives. The names before it are links, and the last one is this page. */
export const basic = () => (
  <TooltipProvider>
    <Breadcrumbs>
      <Breadcrumb href="#harbour">Harbour</Breadcrumb>
      <Breadcrumb href="#projects">Projects</Breadcrumb>
      <Breadcrumb current>Quay repairs</Breadcrumb>
    </Breadcrumbs>
  </TooltipProvider>
);

/** A page reached straight from the navigation: its own name alone. */
export const oneName = () => (
  <TooltipProvider>
    <Breadcrumbs>
      <Breadcrumb current>Projects</Breadcrumb>
    </Breadcrumbs>
  </TooltipProvider>
);

/** "Projects" is a section and not a page, so it is plain text. */
export const notAPage = () => (
  <TooltipProvider>
    <Breadcrumbs>
      <Breadcrumb href="#harbour">Harbour</Breadcrumb>
      <Breadcrumb>Projects</Breadcrumb>
      <Breadcrumb current>Active</Breadcrumb>
    </Breadcrumbs>
  </TooltipProvider>
);

const deep = ["Harbour", "Projects", "North basin", "Quay repairs", "Surveys", "Mooring rings"];

/** More than four names: the first and the last two stay, and the rest wait behind the three dots. */
export const long = () => (
  <TooltipProvider>
    <Breadcrumbs>
      {deep.map((name, i) => (
        <Breadcrumb key={name} href={`#${i}`}>
          {name}
        </Breadcrumb>
      ))}
      <Breadcrumb current>March 2026</Breadcrumb>
    </Breadcrumbs>
  </TooltipProvider>
);

/** The picture must press the three dots, which `Breadcrumbs` draws itself. An app needs nothing like this. */
const markDots = (trail: HTMLElement | null) => trail?.querySelector("button")?.setAttribute("data-sample-trigger", "click");

/** Press the three dots to see the hidden names. One of them is not a page, and a long one is written out. */
export const hiddenNames = () => (
  <TooltipProvider>
    <Breadcrumbs ref={markDots}>
      <Breadcrumb href="#harbour">Harbour</Breadcrumb>
      <Breadcrumb>Projects</Breadcrumb>
      <Breadcrumb href="#north">North basin</Breadcrumb>
      <Breadcrumb href="#quay">Repairs to the quay and the mooring rings along the outer wall</Breadcrumb>
      <Breadcrumb href="#surveys">Surveys</Breadcrumb>
      <Breadcrumb current>March 2026</Breadcrumb>
    </Breadcrumbs>
  </TooltipProvider>
);

/** Names that are too long are cut at the end. Rest the pointer on one to read it whole. */
export const longNames = () => (
  <TooltipProvider>
    <div className="max-w-xl">
      <Breadcrumbs>
        <Breadcrumb href="#harbour">Harbour</Breadcrumb>
        <Breadcrumb href="#repairs">Repairs to the quay and the mooring rings</Breadcrumb>
        <Breadcrumb current data-sample-trigger="hover">
          Survey of the outer wall between the lighthouse and the north basin
        </Breadcrumb>
      </Breadcrumbs>
    </div>
  </TooltipProvider>
);

/** Little room, a long trail and long names: the names are cut, and the dots and the separators keep their places. */
export const narrowRow = () => (
  <TooltipProvider>
    <div className="max-w-sm">
      <Breadcrumbs>
        <Breadcrumb href="#harbour">Harbour of the northern islands</Breadcrumb>
        <Breadcrumb href="#projects">Projects</Breadcrumb>
        <Breadcrumb href="#basin">North basin</Breadcrumb>
        <Breadcrumb href="#repairs">Repairs to the quay and the mooring rings</Breadcrumb>
        <Breadcrumb current>Survey of the outer wall</Breadcrumb>
      </Breadcrumbs>
    </div>
  </TooltipProvider>
);

/** Too little room for four names: two of them wait behind the dots, although the trail is not long. */
export const leastRoom = () => (
  <TooltipProvider>
    <div className="max-w-56">
      <Breadcrumbs>
        <Breadcrumb href="#harbour">Harbour</Breadcrumb>
        <Breadcrumb href="#projects">Projects</Breadcrumb>
        <Breadcrumb href="#repairs">Quay repairs</Breadcrumb>
        <Breadcrumb current>Survey of the outer wall</Breadcrumb>
      </Breadcrumbs>
    </div>
  </TooltipProvider>
);

/** Stands for a framework's link component: it takes the address as `to`. */
const RouterLink = React.forwardRef<HTMLAnchorElement, React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }>(({ to, ...props }, ref) => <a ref={ref} href={to} {...props} />);

/** `asChild` puts the look on the element inside, such as your framework's own link. */
export const withYourOwnLink = () => (
  <TooltipProvider>
    <Breadcrumbs>
      <Breadcrumb asChild>
        <RouterLink to="#projects">Projects</RouterLink>
      </Breadcrumb>
      <Breadcrumb current>Quay repairs</Breadcrumb>
    </Breadcrumbs>
  </TooltipProvider>
);
