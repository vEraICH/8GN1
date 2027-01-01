import { describe, expect, it } from "vitest";
import { finds, plain } from "./words";

describe("finding by words", () => {
  it.each([
    ["germ", "Germany"],
    ["LAND", "Finland"],
    ["sao", "São Paulo"],
    ["SÃO", "Sao Paulo"],
    ["king uni", "United Kingdom"],
    ["  cote  ivoire ", "Côte d’Ivoire"],
    ["lodz", "Łódź"],
    ["strasse", "Hauptstraße"],
    ["istanbul", "İstanbul"],
    ["ไทย", "ประเทศไทย"],
    ["", "Anything"],
    // One apostrophe: the straight one, the curly ones of a phone or a French keyboard, and the one of a Ukrainian one.
    ["d'ivoire", "Côte d’Ivoire"],
    ["d’ivoire", "Cote d'Ivoire"],
    ["d‘ivoire", "Côte d’Ivoire"],
    ["п'ять", "пʼять"],
    ["пʼять", "п’ять"],
    ["hawai'i", "Hawaiʻi"],
  ])("%j finds %j", (typed, text) => expect(finds(typed, text)).toBe(true));

  it.each([
    ["gremany", "Germany"],
    ["united states", "United Kingdom"],
    // The two differ only in a vowel, which is a mark above or below the letter.
    ["กิน", "กุน"],
  ])("%j does not find %j", (typed, text) => expect(finds(typed, text)).toBe(false));

  it("leaves the marks of other writings alone", () => expect(plain("ที่นี่")).toBe("ที่นี่".normalize("NFC")));
});
