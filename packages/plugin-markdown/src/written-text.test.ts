import { describe, expect, it } from "vitest";
import { written, writtenInRich } from "./written-text";

const names = Object.keys(writtenInRich) as (keyof typeof writtenInRich)[];

describe("what you edit looks like what you read", () => {
  it.each(names)("%s has the same classes in the rich editor as in Markdown", (name) => {
    const element = name === "h4" ? ":is(h4,h5,h6)" : name;
    expect(writtenInRich[name].split(" ")).toEqual(written[name].split(" ").map((one) => `[&_${element}]:${one}`));
  });

  it("no element is left out", () => {
    expect([...names, "text"].sort()).toEqual(Object.keys(written).sort());
  });
});
