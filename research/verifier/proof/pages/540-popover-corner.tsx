import { Breadcrumb, Breadcrumbs, Popover, PopoverContent, PopoverTrigger, Shell, ShellBar, ShellBrand, ShellMain, ShellNav, ShellNavItem, TooltipProvider } from "@8gn1/ui";

const before = ["Today", "Berths", "Arrivals", "Departures", "Tides", "Weather", "Tasks", "Repairs", "Files", "Reports", "Invoices", "Customers", "Equipment"];
const after = ["Settings", "Help"];

export default function App() {
  return (
    <TooltipProvider>
      <Shell nav="top">
        <ShellNav label="Main">
          <ShellBrand name="Harbour" href="#home" />
          {before.map((place) => (
            <ShellNavItem key={place} href={`#${place}`} current={place === "Berths"}>
              {place}
            </ShellNavItem>
          ))}
          <Popover>
            <PopoverTrigger asChild>
              <ShellNavItem asChild>
                <button type="button">Notifications</button>
              </ShellNavItem>
            </PopoverTrigger>
            <PopoverContent aria-label="Notifications" className="w-72 p-3">
              <p className="text-body">The pilot boat is due at 14:20.</p>
              <p className="text-body">Berth 4 is free from tomorrow.</p>
            </PopoverContent>
          </Popover>
          {after.map((place) => (
            <ShellNavItem key={place} href={`#${place}`}>
              {place}
            </ShellNavItem>
          ))}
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
