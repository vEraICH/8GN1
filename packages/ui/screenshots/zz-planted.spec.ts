import { expect, test } from "@playwright/test";

// Planted for a try of the workflow (#679). Undone before the review.
test("planted: fails ::error title=made up::a name in the form of a command", () => expect(1).toBe(2));
test("planted: skipped", () => test.skip(true, "planted"));
test.describe(() => {
  test.describe.configure({ retries: 1 });
  test("planted: flaky", ({}, info) => expect(info.retry).toBe(1));
});
