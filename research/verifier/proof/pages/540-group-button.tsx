import { Breadcrumb, Breadcrumbs, Button, Shell, ShellBar, ShellBrand, ShellMain, ShellNav, ShellNavGroup, ShellNavItem, TooltipProvider } from "@8gn1/ui";

const places = ["Today", "Berths", "Arrivals", "Departures", "Tides", "Weather", "Tasks", "Repairs", "Files", "Reports", "Invoices", "Customers", "Equipment", "Contracts"];
const teams = ["Pilots", "Divers", "Crane crew"];

export default function App() {
  return (
    <TooltipProvider>
      <Shell nav="top">
        <ShellNav label="Main">
          <ShellBrand name="Harbour" href="#home" />
          {places.map((place) => (
            <ShellNavItem key={place} href={`#${place}`} current={place === "Berths"}>
              {place}
            </ShellNavItem>
          ))}
          <ShellNavGroup label="Teams">
            {teams.map((team) => (
              <ShellNavItem key={team} href={`#${team}`}>
                {team}
              </ShellNavItem>
            ))}
            <Button variant="secondary" size="sm">
              New team
            </Button>
          </ShellNavGroup>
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
