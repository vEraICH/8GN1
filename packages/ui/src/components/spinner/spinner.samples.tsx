import { Spinner } from "./spinner";

/** On its own. It is named "Loading" for a screen reader. */
export const basic = () => <Spinner />;

/** Beside words that say what is being waited for. It takes their colour. */
export const withWords = () => (
  <p className="flex items-center gap-2 text-small role-subtle">
    <Spinner label="Loading the report" />
    Loading the report
  </p>
);
