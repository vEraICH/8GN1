// A component's samples as code that stands alone. In the package's source a sample imports its neighbours by path,
// and leans on helpers beside it. A reader, and an agent, gets it with both, and with the package's own name.

interface Chunk {
  /** The statement, with the comment above it. */
  text: string;
  /** What it gives a name to. */
  name: string;
  /** It is a sample, not a helper. */
  sample: boolean;
}

const IMPORT = /^import (?:\* as (\w+)|\{([^}]*)\}) from "([^"]+)";\n?/gm;
/** The code without what is only read: comments, and words in quotes. */
const bare = (code: string) => code.replace(/\/\*[\s\S]*?\*\/|(?<![:"'])\/\/.*$/gm, "").replace(/"[^"\n]*"/g, '""');
/** Whether code reads the value or type called `name`. The name of an attribute or of a field is not one. */
const uses = (code: string, name: string) => new RegExp(`(?<![\\w$-])(?<![^.]\\.)${name}(?![\\w-]|:|=[^=>])`).test(code);
/** Whether code uses one sample inside another. Many a sample is called what an attribute is: "loading". */
const shows = (code: string, name: string) => new RegExp(`(?<![\\w.])${name}\\(|<${name}[\\s/>]|\\{${name}\\}`).test(code);

/** The file cut into its statements. Each begins at the edge of the page, after an empty line or the statement before it. */
function chunks(source: string): Chunk[] {
  const found: Chunk[] = [];
  let lines: string[] = [];
  let named = "";
  const close = () => {
    const text = lines.join("\n").trim();
    if (text) found.push({ text, name: named, sample: /^export (?:const|function) /m.test(text) });
    lines = [];
    named = "";
  };
  for (const line of source.split("\n")) {
    const starts = /^(?:export )?(?:const|let|function|type|interface) (\w+)/.exec(line);
    // A new comment, or a new statement with no comment of its own, ends the one before.
    if (named && (starts || /^\/[*/]/.test(line))) close();
    lines.push(line);
    if (starts) named = starts[1]!;
  }
  close();
  return found;
}

/** The marks that the pictures of the samples are taken by say nothing to a reader. */
const clean = (source: string) => source.replace(/ data-sample-[a-z-]+(?:="[^"]*")?(?=[\s/>])/g, "");

/** The samples called `names`, with every helper they lean on and the imports they need. */
export function standAlone(source: string, names: string[]): string {
  const tidy = clean(source);
  const all = chunks(tidy.replace(IMPORT, ""));
  const wanted = new Set(all.filter((c) => names.includes(c.name)));
  for (let before = -1; before !== wanted.size; ) {
    before = wanted.size;
    for (const c of all) if (!wanted.has(c) && [...wanted].some((w) => (c.sample ? shows : uses)(bare(w.text), c.name))) wanted.add(c);
  }
  const body = all.filter((c) => wanted.has(c)).map((c) => c.text).join("\n\n");
  const code = bare(body);
  const whole: string[] = [];
  const parts = new Map<string, string[]>();
  for (const [, space, list = "", from] of tidy.matchAll(IMPORT)) {
    const address = from!.startsWith(".") ? "@8gn1/ui" : from!;
    if (space) uses(code, space) && whole.push(`import * as ${space} from "${address}";`);
    else {
      const used = list.split(",").map((part) => part.trim()).filter((part) => part && uses(code, part.replace(/^type /, "").replace(/^.* as /, "")));
      parts.set(address, [...new Set([...(parts.get(address) ?? []), ...used])]);
    }
  }
  const plain = (part: string) => part.replace(/^type /, "");
  const imports = [...parts].filter(([, list]) => list.length).map(([address, list]) => `import { ${list.sort((a, b) => plain(a).localeCompare(plain(b))).join(", ")} } from "${address}";`);
  return `${[...whole, ...imports].join("\n")}\n\n${body}`;
}
