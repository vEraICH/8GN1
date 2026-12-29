import { useEffect, useState } from "react";
import { BarChart, Card, CardContent, CardHeader, CardTitle, LoadingBar, Skeleton } from "@8gn1/ui";
import { euro, feeIn, formatMonth, MONTHS, THIS_MONTH } from "../lib";
import { ChartText, PageHeader, Stat } from "../parts";
import { useStore } from "../store";

export default function Reports() {
  const { customers } = useStore();
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 1000);
    return () => window.clearTimeout(timer);
  }, []);

  if (loading)
    return (
      <>
        <PageHeader title="Reports" />
        <LoadingBar label="Loading reports" />
        <div aria-busy="true" className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            <Skeleton className="h-80 w-full" />
            <Skeleton className="h-80 w-full" />
          </div>
        </div>
      </>
    );

  const active = customers.filter((c) => c.status === "active");
  const income = MONTHS.map((month) => {
    const total = customers.reduce((sum, c) => sum + (feeIn(c, month) ?? 0), 0);
    return { key: month, label: formatMonth(month), value: total, valueLabel: euro(total), muted: month === THIS_MONTH };
  });
  const thisMonth = income[income.length - 1];

  const perCity = new Map<string, number>();
  for (const c of customers) {
    if (c.status === "ended") continue;
    const city = c.city || "No city";
    perCity.set(city, (perCity.get(city) ?? 0) + 1);
  }
  const cities = [...perCity]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([city, n]) => ({ key: city, label: city, value: n, valueLabel: String(n) }));

  return (
    <>
      <PageHeader title="Reports" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Active customers" value={active.length} />
        <Stat label="Machines out" value={active.reduce((sum, c) => sum + c.machines, 0)} hint="At active customers" />
        <Stat label="Income this month" value={thisMonth.valueLabel} hint={thisMonth.label} />
        <Stat label="Customers on hold" value={customers.filter((c) => c.status === "on-hold").length} />
      </div>
      <div className="grid items-start gap-3 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Income in the last twelve months</CardTitle>
            <p className="text-xs text-muted">The lighter bar is this month.</p>
          </CardHeader>
          <CardContent>
            <BarChart orientation="horizontal" bars={income} label={`Income by month, ${thisMonth.valueLabel} this month`} />
            <ChartText rows={income} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Customers in each city</CardTitle>
            <p className="text-xs text-muted">Active and on hold. Ended contracts are left out.</p>
          </CardHeader>
          <CardContent>
            <BarChart orientation="horizontal" bars={cities} label={`Customers in each of ${cities.length} cities`} />
            <ChartText rows={cities} />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
