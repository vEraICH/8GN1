// The words of the page Foundations. The page says each note beside its figure. The copy an agent reads has no figures,
// so there the rule book's own part on the subject, with its numbers, stands under the note.
import { section } from "./theming-text";

export const foundationsLede = "The values every component is drawn from: room, height, corners, text, shadows and colour.";

interface Foundation {
  title: string;
  note: string;
  /** The parts of the rule book on it, by their headings. */
  rules?: string[];
}

const all = {
  density: {
    title: "Density",
    note: "One value, the spacing step, sets every gap, padding and height. A page starts comfortable, which has a sixth more room than compact. Density makes a region compact. Text keeps one size in both. On a phone every region is comfortable.",
    rules: ["Sizes count from 15 pixels", "Density"],
  },
  heights: {
    title: "Control heights",
    note: "Four names, and one name is one height on every control, so a button and a field with the same name line up. Extra small and small carry the small text step; medium and large carry the body step.",
    rules: ["Size names of controls"],
  },
  corners: {
    title: "Corners",
    note: "One dial, and three corners worked out from it: small for a control, medium for a card, large for a dialog. A theme picks a step by name, with data-corners on the page's root.",
    rules: ["Corners, edges and shadow"],
  },
  ladder: {
    title: "Text sizes",
    note: "Five steps, each a size with its line height. There are no others.",
    rules: ["Text: a step and a role"],
  },
  roles: {
    title: "Text roles",
    note: "Three roles, each a colour and a weight together: strong, default and subtle. The small capital label is for a heading over a group in a dense place.",
  },
  shadows: {
    title: "Shadows",
    note: "A shadow means one thing in 8GN1: this floats above a live page. A card and a button lie on the page, so they have none. A menu, a tooltip, a hover card and a message float, so they have one. A dialog dims the page behind it, and that shade does the lifting, so it has a border and no shadow.",
  },
  ring: {
    title: "The focus ring",
    note: "It shows where the keyboard is. It is drawn as an outline in a shade of the brand colour, so it is still there on a page that forces its own colours.",
  },
  tones: {
    title: "Tones",
    note: "Five tones say what kind of news something is: neutral, success, warning, danger and accent. Each has three colours: a pale fill, a mark for an icon or a dot, and a shade for words on the fill. Accent follows the brand colour. Badge and Banner wear these.",
    rules: ["Colour says what something is"],
  },
  charts: {
    title: "Chart colours",
    note: "A chart with one series is in the brand colour. One with more takes these six, always in this order, and a seventh is never made up. The tones are not series colours. In the light theme, 2 to 5 are pale on white, so a chart also has its labels and its table. The charts are in a plug-in.",
  },
} satisfies Record<string, Foundation>;

export const FOUNDATIONS: Record<keyof typeof all, Foundation> = all;

export const foundationsText = Object.values(FOUNDATIONS)
  .flatMap((f) => [`## ${f.title}`, "", f.note, "", ...(f.rules ?? []).flatMap((title) => [section(title), ""])])
  .join("\n");
