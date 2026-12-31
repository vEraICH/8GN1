import { Fragment, useEffect, useRef, type ReactNode } from "react";
import {
  Avatar,
  ConfirmDialog,
  EmptyState,
  initials,
  Link,
  Shell,
  ShellBrand,
  ShellNav,
  ShellNavFooter,
  ShellNavItem,
  ToasterProvider,
  TooltipProvider,
} from "@8gn1/ui";
import CustomerForm from "./pages/CustomerForm";
import CustomerPage from "./pages/CustomerPage";
import Customers from "./pages/Customers";
import Plans from "./pages/Plans";
import Reports from "./pages/Reports";
import SettingsPage from "./pages/SettingsPage";
import { Page } from "./parts";
import { useRouter } from "./router";
import { StoreContext, useAppState } from "./store";

const icon = (path: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d={path} />
  </svg>
);

const PLACES = [
  { id: "customers", name: "Customers", icon: icon("M4 21V5h10v16M14 10h6v11M2 21h20M7 9h4M7 13h4M7 17h4") },
  { id: "reports", name: "Reports", icon: icon("M4 20V10M10 20V4M16 20v-7M2 20h20") },
  { id: "plans", name: "Plans & billing", icon: icon("M3 6h18v12H3zM3 10h18M7 15h4") },
  { id: "settings", name: "Settings", icon: icon("M4 7h9M17 7h3M4 17h3M11 17h9M15 4v6M9 14v6") },
];

export default function App() {
  const store = useAppState();
  const { path, leave, ask, stay } = useRouter();
  const [, first = "", id, action] = path.split("/");
  const place = PLACES.some((p) => p.id === first) ? first : "customers";

  // A new place starts at its top, with the focus in it.
  const shownPath = useRef(path);
  useEffect(() => {
    if (shownPath.current === path) return;
    shownPath.current = path;
    window.scrollTo(0, 0);
    document.getElementById("page")?.focus({ preventScroll: true });
  }, [path]);

  let page: ReactNode;
  if (place === "reports") page = <Reports />;
  else if (place === "plans") page = <Plans />;
  else if (place === "settings") page = <SettingsPage />;
  else if (!id) page = <Customers />;
  else if (id === "new") page = <CustomerForm leave={leave} />;
  else {
    const customer = store.customers.find((c) => c.id === id);
    if (!customer)
      page = (
        <Page trail={[{ name: "Customers", href: "#/customers" }, { name: "Not found" }]}>
          <EmptyState
            title="This customer is not here"
            hint="A customer added earlier is gone once the app has been closed or reloaded."
            action={<Link href="#/customers">All customers</Link>}
          />
        </Page>
      );
    else if (action === "edit") page = <CustomerForm customer={customer} leave={leave} />;
    else page = <CustomerPage customer={customer} />;
  }

  return (
    <StoreContext.Provider value={store}>
      <TooltipProvider>
        <ToasterProvider>
          <Shell nav="top">
            <ShellNav label="Main">
              <ShellBrand name="Another Coffee" href="#/customers" />
              {PLACES.map((p) => (
                <ShellNavItem key={p.id} href={`#/${p.id}`} icon={p.icon} current={place === p.id}>
                  {p.name}
                </ShellNavItem>
              ))}
              <ShellNavFooter>
                <ShellNavItem href="#/settings" icon={<Avatar fallback={initials(store.me.name)} aria-hidden="true" />}>
                  {store.me.name}
                </ShellNavItem>
              </ShellNavFooter>
            </ShellNav>
            {/* A page of its own for each address, so nothing typed on one is carried to the next. */}
            <Fragment key={path}>{page}</Fragment>
          </Shell>
          <ConfirmDialog
            open={ask !== null}
            onOpenChange={(open) => !open && stay()}
            title="Leave without saving?"
            description="What you have typed on this page has not been saved and will be lost."
            confirmLabel="Leave page"
            cancelLabel="Stay here"
            onConfirm={() => ask?.go()}
          />
        </ToasterProvider>
      </TooltipProvider>
    </StoreContext.Provider>
  );
}
