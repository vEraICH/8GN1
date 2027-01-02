import { useEffect, useState } from "react";
import { Card, CardContent } from "@8gn1/ui";
import { BarChart, LineChart, Series } from "@8gn1/plugin-chart";
import { money, month } from "../format";
import { NumberTiles, Page } from "../parts";
import { today, useStore } from "../store";

export function Reports() {
  const { customers } = useStore();
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    // Stands in for a server.
    const timer = setTimeout(() => setLoading(false), 1000);
    return () => clearTimeout(timer);
  }, []);

  const active = customers.filter((one) => one.status === "active");
  const income = customers[0].fees.map(({ month: key }) => ({
    key,
    month: month(key),
    amount: customers.reduce((sum, one) => sum + (one.fees.find((fee) => fee.month === key)?.amount ?? 0), 0),
  }));

  const perCity = new Map<string, number>();
  for (const one of customers) {
    if (one.status === "ended") continue;
    const city = one.city || "No city";
    perCity.set(city, (perCity.get(city) ?? 0) + 1);
  }
  const cities = [...perCity]
    .map(([city, count]) => ({ city, count }))
    .sort((a, b) => b.count - a.count || a.city.localeCompare(b.city));

  return (
    <Page title="Reports">
      {loading && (
        <p className="sr-only" role="status">
          Loading the reports
        </p>
      )}
      <NumberTiles
        columns={4}
        loading={loading}
        tiles={[
          { label: "Active customers", value: active.length },
          { label: "Machines out", value: active.reduce((sum, one) => sum + one.machines, 0), detail: "At active customers" },
          {
            label: "Income this month",
            value: money(income.find((row) => row.key === today.slice(0, 7))?.amount ?? 0),
          },
          { label: "Customers on hold", value: customers.filter((one) => one.status === "on-hold").length },
        ]}
      />
      <Card>
        <CardContent className="pt-3.5">
          <LineChart
            data={income}
            x="month"
            label="Income, by month"
            description="Euro, last twelve months"
            format={money}
            fromZero
            loading={loading}
          >
            <Series field="amount" label="Income" />
          </LineChart>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-3.5">
          <BarChart
            data={cities}
            x="city"
            label="Customers, by city"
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
    </Page>
  );
}
