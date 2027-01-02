import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Avatar,
  ConfirmDialog,
  EmptyState,
  Shell,
  ShellBrand,
  ShellNav,
  ShellNavFooter,
  ShellNavItem,
  ToasterProvider,
  TooltipProvider,
  initials,
} from "@8gn1/ui";
import { Page } from "./parts";
import { Customer } from "./pages/Customer";
import { CustomerForm } from "./pages/CustomerForm";
import { Customers, noFilters, type Filters } from "./pages/Customers";
import { Plans } from "./pages/Plans";
import { Reports } from "./pages/Reports";
import { Settings } from "./pages/Settings";
import { stay, useRoute } from "./router";
import { StoreProvider, useStore } from "./store";

const icon = (path: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={path} />
  </svg>
);

const places = [
  { to: "/customers", words: "Customers", icon: icon("M4 21V5l8-2v18M12 9l8 2v10M2 21h20M7 8h2M7 12h2M7 16h2M15 14h2M15 17h2") },
  { to: "/reports", words: "Reports", icon: icon("M4 20h16M7 16v-5M12 16V5M17 16v-8") },
  { to: "/plan", words: "Plans & billing", icon: icon("M3 6h18v12H3zM3 10h18M7 15h4") },
  { to: "/settings", words: "Settings", icon: icon("M4 7h9M19 7h1M4 17h3M13 17h7M16 4v6M10 14v6") },
];

function Frame() {
  const { customers, me } = useStore();
  const { path, leave } = useRoute();
  // Kept here, so that coming back to the list finds it as it was.
  const [filters, setFilters] = useState<Filters>(noFilters);

  // A new page starts at its top, with the focus in it.
  const shown = useRef(path);
  useEffect(() => {
    if (shown.current === path) return;
    shown.current = path;
    window.scrollTo(0, 0);
    const page = document.getElementById("page");
    page?.closest("main")?.scrollTo(0, 0);
    page?.focus({ preventScroll: true });
  }, [path]);

  const [, section = "", id, action] = path.split("/");
  const customer = customers.find((one) => one.id === id);

  let page: ReactNode = null;
  if (section === "customers" && !id) page = <Customers filters={filters} setFilters={setFilters} />;
  else if (section === "customers" && id === "new") page = <CustomerForm />;
  else if (section === "customers" && customer && !action) page = <Customer key={id} customer={customer} />;
  else if (section === "customers" && customer && action === "edit") page = <CustomerForm key={id} customer={customer} />;
  else if (section === "reports") page = <Reports />;
  else if (section === "plan") page = <Plans />;
  else if (section === "settings") page = <Settings />;

  return (
    <Shell nav="top">
      <ShellNav label="Main">
        <ShellBrand name="Another Coffee" href="#/customers" />
        {places.map((place) => (
          <ShellNavItem key={place.to} href={`#${place.to}`} icon={place.icon} current={`/${section}` === place.to}>
            {place.words}
          </ShellNavItem>
        ))}
        <ShellNavFooter>
          <ShellNavItem href="#/settings" icon={<Avatar fallback={initials(me.name)} aria-hidden="true" />}>
            {me.name}
          </ShellNavItem>
        </ShellNavFooter>
      </ShellNav>
      {page ?? (
        <Page title="Not found" parents={[{ name: "Customers", to: "/customers" }]}>
          <div className="grid h-64 w-full min-w-0">
            <EmptyState title="There is no page at this address" hint="Customers added here are gone after a reload." />
          </div>
        </Page>
      )}
      <ConfirmDialog
        open={leave !== null}
        onOpenChange={(open) => !open && stay()}
        title="Leave without saving?"
        description="Your changes on this page are not saved and will be lost."
        cancelLabel="Keep editing"
        confirmLabel="Leave without saving"
        onConfirm={() => {
          stay();
          leave?.();
        }}
      />
    </Shell>
  );
}

export default function App() {
  return (
    <TooltipProvider>
      <ToasterProvider>
        <StoreProvider>
          <Frame />
        </StoreProvider>
      </ToasterProvider>
    </TooltipProvider>
  );
}
