import { Avatar, EmptyState, initials, ToasterProvider } from "@8gn1/ui";
import Customer from "./pages/Customer";
import CustomerForm from "./pages/CustomerForm";
import Customers from "./pages/Customers";
import Plans from "./pages/Plans";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import { linkClass } from "./parts";
import { RouterProvider, useRouter } from "./router";
import { StoreProvider, useStore } from "./store";

const PLACES = [
  ["customers", "Customers"],
  ["reports", "Reports"],
  ["plans", "Plans & billing"],
  ["settings", "Settings"],
];

function Page() {
  const { path } = useRouter();
  const { customers } = useStore();
  const [, place, id, action] = path.split("/");

  if (place === "reports") return <Reports />;
  if (place === "plans") return <Plans />;
  if (place === "settings") return <Settings />;
  if (place === "customers" && !id) return <Customers />;
  if (place === "customers" && id === "new") return <CustomerForm key="new" />;
  const customer = place === "customers" ? customers.find((c) => c.id === id) : undefined;
  if (customer && action === "edit") return <CustomerForm key={customer.id} customer={customer} />;
  if (customer && !action) return <Customer key={customer.id} customer={customer} />;
  return (
    <div className="h-64">
      <EmptyState
        title="This page does not exist"
        hint="A customer added earlier is gone if the app was reloaded."
        action={
          <a className={linkClass} href="#/customers">
            Go to customers
          </a>
        }
      />
    </div>
  );
}

function Shell() {
  const { path } = useRouter();
  const { me } = useStore();
  const place = path.split("/")[1];

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground md:flex-row">
      <div className="flex flex-col gap-2 border-b border-border bg-sidebar p-3 md:sticky md:top-0 md:h-screen md:w-56 md:shrink-0 md:border-b-0 md:border-r">
        <p className="font-display text-base font-semibold">Another Coffee</p>
        <nav aria-label="Main">
          <ul className="grid grid-cols-4 gap-1 md:flex md:flex-col">
            {PLACES.map(([key, label]) => (
              <li key={key} className="flex">
                <a
                  href={`#/${key}`}
                  aria-current={place === key ? "page" : undefined}
                  className={`flex w-full items-center justify-center rounded-md px-2 py-2 text-center text-sm md:justify-start ${
                    place === key ? "bg-active font-semibold text-foreground" : "text-foreground-2 hover:bg-hover"
                  }`}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2 text-xs text-foreground-2 md:mt-auto">
          <Avatar aria-hidden fallback={initials(me.name)} />
          <span className="min-w-0 break-words">Signed in as {me.name}</span>
        </div>
      </div>
      <main className="flex min-w-0 flex-1 flex-col gap-4 p-3 md:p-6">
        <Page />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ToasterProvider>
      <StoreProvider>
        <RouterProvider>
          <Shell />
        </RouterProvider>
      </StoreProvider>
    </ToasterProvider>
  );
}
