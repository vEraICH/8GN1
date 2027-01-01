/* Finding by words. "sao" finds "São Paulo", and "king uni" finds "United Kingdom". */

/** Letters that are not a plain letter with a mark on it, so the browser cannot take them apart. */
const LETTERS: Record<string, string> = { ß: "ss", æ: "ae", œ: "oe", ø: "o", đ: "d", ł: "l", ı: "i" };

/** Small letters without accents, and one apostrophe: a phone and a French or Ukrainian keyboard write curly ones, and
 *  Hawaiian has one that is a letter. Only the marks of Latin, Greek and Cyrillic writing go: in Thai or Hindi a mark is
 *  a vowel, and without it the word is another one. */
export const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[ßæœøđłı]/g, (letter) => LETTERS[letter]!)
    .replace(/[\u2018\u2019\u201b\u02bb\u02bc\uff07]/g, "'")
    .normalize("NFC")
    .trim();

/** Is every word that was typed somewhere in the text, in any order? */
export function finds(typed: string, text: string) {
  const inside = plain(text);
  return plain(typed)
    .split(/\s+/)
    .every((word) => inside.includes(word));
}
