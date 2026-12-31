import { useEffect, useState } from "react";
import { Card, CardContent, LoadingBar } from "@8gn1/ui";
import { BarChart, Series } from "@8gn1/plugin-chart";
import { money, monthLong, monthName, MONTHS, THIS_MONTH } from "../model";
import { Page, Tiles } from "../parts";
import { useStore } from "../store";

export default function Reports() {
  const { customers } = useStore();
  const [loading, setLoading] = useState(true);

  // Stands in for a request to a server.
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 1000);
    return () => clearTimeout(timer);
  }, []);

  const active = customers.filter((c) => c.status === "active");
  const income = MONTHS.map((month) => ({
    month,
    total: customers.reduce((sum, c) => sum + (c.fees.find((f) => f.month === month)?.amount ?? 0), 0),
  }));

  const perCity = new Map<string, number>();
  for (const c of customers) {
    if (c.status === "ended") continue;
    const city = c.city || "No city";
    perCity.set(city, (perCity.get(city) ?? 0) + 1);
  }
  const cities = [...perCity]
    .map(([city, count]) => ({ city, count }))
    .sort((a, b) => b.count - a.count || a.city.localeCompare(b.city));

  return (
    <Page trail={[{ name: "Reports" }]}>
      {loading && <LoadingBar label="Loading the reports" />}
      <Tiles
        loading={loading}
        tiles={[
          { label: "Active customers", value: String(active.length) },
          {
            label: "Machines out",
            value: String(active.reduce((sum, c) => sum + c.machines, 0)),
            detail: "At active customers",
          },
          {
            label: "Income this month",
            value: money(income.find((m) => m.month === THIS_MONTH)?.total ?? 0),
            detail: `Fees recorded for ${monthLong(THIS_MONTH)}`,
          },
          { label: "Customers on hold", value: String(customers.filter((c) => c.status === "on-hold").length) },
        ]}
      />
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        <Card>
          <CardContent className="pt-3.5">
            <BarChart
              data={income.map((m) => ({ month: monthName(m.month), total: m.total }))}
              x="month"
              label="Income in each of the last twelve months"
              format={money}
              loading={loading}
            >
              <Series field="total" label="Income" />
            </BarChart>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-3.5">
            <BarChart
              data={cities}
              x="city"
              label="Customers in each city"
              description="Active and on hold"
              orientation="horizontal"
              size="lg"
              showValues
              loading={loading}
            >
              <Series field="count" label="Customers" />
            </BarChart>
          </CardContent>
        </Card>
      </div>
    </Page>
  );
}
