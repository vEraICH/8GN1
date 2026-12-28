import { ChartEmpty } from "@8gn1/plugin-chart";

/** A chart with nothing to show keeps its name. */
export const Default = () => <ChartEmpty label="Deals won, by month" />;

/** A line under the name, and words that say why there is nothing. */
export const Words = () => <ChartEmpty label="Deals won, by month" description="This year, in baht" emptyLabel="No deal has been won yet" />;
