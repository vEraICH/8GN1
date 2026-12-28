import { describe, expect, it } from "vitest";
import { fitText } from "./chart-text";

/** Every letter is one wide. */
const letters = (text: string) => text.length;

describe("fitText", () => {
  it("leaves a name that fits as it is", () => {
    expect(fitText("North Quay", 10, 1, letters)).toEqual(["North Quay"]);
  });

  it("breaks between words, on as many lines as it may use", () => {
    expect(fitText("Container Terminal East", 10, 3, letters)).toEqual(["Container", "Terminal", "East"]);
  });

  it("keeps the last word when it cuts a name, for that is what tells two places apart", () => {
    expect(fitText("Container Terminal East", 15, 1, letters)).toEqual(["Container…East"]);
    expect(fitText("Container Terminal West", 15, 1, letters)).toEqual(["Container…West"]);
  });

  it("cuts one long word at its end", () => {
    expect(fitText("Breakwater", 6, 2, letters)).toEqual(["Break…"]);
  });

  it("breaks Thai, which has no spaces, between its words, and never inside a letter with its marks", () => {
    const lines = fitText("ท่าเรือแหลมฉบัง", 9, 2, letters);
    expect(lines).toHaveLength(2);
    expect(lines.join("")).toBe("ท่าเรือแหลมฉบัง");
    expect(fitText("ที่", 1, 1, letters)).toEqual(["…"]);
  });

  it("ends, however little room there is", () => {
    expect(fitText("Quay", 0, 3, letters)).toEqual(["…"]);
    expect(fitText("", 0, 3, letters)).toEqual([""]);
  });
});
