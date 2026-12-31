import * as React from "react";
import { Avatar, Breadcrumb, Breadcrumbs, Shell, ShellBar, ShellBrand, ShellMain, ShellNav, ShellNavFooter, ShellNavItem, TooltipProvider } from "@8gn1/ui";

const places = ["Today", "Berths", "Arrivals", "Departures", "Tides", "Weather", "Tasks", "Repairs", "Files", "Reports", "Invoices", "Staff"];

const logo =
  "data:image/svg+xml," +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="28"><rect width="200" height="28" rx="6" fill="#1f5f8b"/><text x="100" y="19" font-family="sans-serif" font-size="13" text-anchor="middle" fill="#fff">North Harbour Authority</text></svg>');

/** The partner's logo comes from the server, a moment after the page. */
function Partner() {
  const [src, setSrc] = React.useState<string>();
  React.useEffect(() => {
    const later = window.setTimeout(() => setSrc(logo), 800);
    return () => window.clearTimeout(later);
  }, []);
  return <img src={src} alt="" />;
}

export default function App() {
  return (
    <TooltipProvider>
      <Shell nav="top">
        <ShellNav label="Main">
          <ShellBrand name="Harbour" href="#home" />
          <Partner />
          {places.map((place) => (
            <ShellNavItem key={place} href={`#${place}`} current={place === "Berths"}>
              {place}
            </ShellNavItem>
          ))}
          <ShellNavFooter>
            <ShellNavItem href="#account" icon={<Avatar fallback="ML" aria-hidden="true" />}>
              Mara Lindholm
            </ShellNavItem>
          </ShellNavFooter>
        </ShellNav>
        <ShellBar>
          <Breadcrumbs>
            <Breadcrumb current>Berths</Breadcrumb>
          </Breadcrumbs>
        </ShellBar>
        <ShellMain>
          <p className="text-body">Nine berths, six of them taken.</p>
        </ShellMain>
      </Shell>
    </TooltipProvider>
  );
}
