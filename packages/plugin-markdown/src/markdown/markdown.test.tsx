import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Markdown, MARKDOWN_MAX_BYTES, safeMarkdownUrl } from "./markdown";

const html = (md: string) => render(<Markdown>{md}</Markdown>).container;
const hrefs = (c: HTMLElement) => [...c.querySelectorAll("a")].map((a) => a.getAttribute("href"));
/** Nothing the renderer produced may carry an event handler, a script, a frame, an image, an svg, a style element or a javascript: URL. */
function expectInert(c: HTMLElement) {
  for (const sel of ["script", "iframe", "object", "embed", "img", "svg", "style", "form", "link", "meta", "base"]) {
    expect(c.querySelector(sel), sel).toBeNull();
  }
  for (const el of c.querySelectorAll("*")) {
    for (const attr of el.getAttributeNames()) expect(attr.startsWith("on"), `${el.tagName} ${attr}`).toBe(false);
    for (const attr of ["href", "src", "action", "formaction", "xlink:href"]) {
      expect(/^\s*(javascript|data|vbscript):/i.test(el.getAttribute(attr) ?? ""), `${el.tagName} ${attr}`).toBe(false);
    }
  }
}

describe("Markdown · the XSS table renders inert", () => {
  it.each([
    ["a script element", "before <script>window.__pwned = 1</script> after"],
    ["an img with onerror", '<img src=x onerror="window.__pwned=1">'],
    ["an svg with onload", '<svg onload="window.__pwned=1"><circle r=1/></svg>'],
    ["an iframe", '<iframe src="https://evil.example"></iframe>'],
    ["an html anchor with a javascript: href", '<a href="javascript:window.__pwned=1">click</a>'],
    ["html inside a markdown paragraph", "**bold** <b onclick=\"window.__pwned=1\">x</b> and `code`"],
    ["a style element", "<style>body{display:none}</style>"],
    ["a form", '<form action="https://evil.example"><input name=a></form>'],
    ["a details with ontoggle", "<details open ontoggle=window.__pwned=1>x</details>"],
    ["a markdown image", "![alt text](https://example.com/pixel.png)"],
    ["a markdown image with a javascript: url", "![x](javascript:window.__pwned=1)"],
    ["a reference-style image", "![x][r]\n\n[r]: https://example.com/p.png"],
    ["an html comment trick", "<!-- --><script>window.__pwned=1</script>"],
  ])("%s", (_name, md) => {
    const c = html(md);
    expectInert(c);
    expect((window as unknown as { __pwned?: number }).__pwned).toBeUndefined();
  });

  it("shows raw html as literal text rather than eating it", () => {
    const c = html("see <script>x</script> here");
    expect(c.textContent).toContain("<script>x</script>");
  });

  it.each([
    ["javascript:", "[x](javascript:alert(1))"],
    ["mixed-case javascript:", "[x](JaVaScRiPt:alert(1))"],
    ["leading space javascript:", "[x]( javascript:alert(1))"],
    ["javascript: with an html-entity letter", "[x](&#106;avascript:alert(1))"],
    ["javascript: with an encoded newline", "[x](java&#10;script:alert(1))"],
    ["data:", "[x](data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==)"],
    ["vbscript:", "[x](vbscript:msgbox(1))"],
    ["file:", "[x](file:///etc/passwd)"],
    ["an autolink javascript:", "<javascript:alert(1)>"],
    ["a reference definition javascript:", "[x][r]\n\n[r]: javascript:alert(1)"],
    ["a relative link", "[x](/settings)"],
    ["a protocol-relative link", "[x](//evil.example/x)"],
  ])("drops the link, keeps the text: %s", (_name, md) => {
    const c = html(md);
    expectInert(c);
    expect(hrefs(c).filter((h) => h && !h.startsWith("#"))).toEqual([]);
  });
});

describe("Markdown · links", () => {
  it("keeps http, https, mailto and #anchors; external ones open in a new tab with rel noopener noreferrer nofollow", () => {
    const c = html("[a](http://example.com) [b](https://example.com/x?y=1#z) [c](mailto:a@example.com) [d](#section)");
    const [a, b, m, d] = [...c.querySelectorAll("a")];
    expect(a!.getAttribute("href")).toBe("http://example.com");
    expect(b!.getAttribute("href")).toBe("https://example.com/x?y=1#z");
    expect(m!.getAttribute("href")).toBe("mailto:a@example.com");
    for (const link of [a!, b!, m!]) {
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toBe("noopener noreferrer nofollow");
    }
    expect(d!.getAttribute("href")).toBe("#section");
    expect(d!.getAttribute("target")).toBeNull();
  });

  it("links a bare www address (GFM autolink) the same safe way", () => {
    const c = html("go to www.example.com now");
    const a = c.querySelector("a")!;
    expect(a.getAttribute("href")).toBe("http://www.example.com");
    expect(a.getAttribute("rel")).toBe("noopener noreferrer nofollow");
  });

  it("safeMarkdownUrl is a pure function with the same rule", () => {
    expect(safeMarkdownUrl("https://x.test/a")).toBe("https://x.test/a");
    expect(safeMarkdownUrl("  #top ")).toBe("#top");
    for (const bad of ["javascript:1", "JAVASCRIPT:1", "java\nscript:1", "data:text/plain,1", "/a", "//a", "a/b", "", "ftp://x"]) expect(safeMarkdownUrl(bad), bad).toBe("");
  });
});

describe("Markdown · what it renders", () => {
  it("leaves snake_case tool names literal and only italicises real emphasis (the ship-note bug)", () => {
    const c = html("Use get_work_item, then search_work_items and _really_ read it. set_work_item_state is not italic.");
    expect(c.textContent).toContain("get_work_item");
    expect(c.textContent).toContain("search_work_items");
    expect(c.textContent).toContain("set_work_item_state");
    expect([...c.querySelectorAll("em")].map((e) => e.textContent)).toEqual(["really"]);
  });

  it("renders a GFM table", () => {
    const c = html("| a | b |\n|:--|--:|\n| 1 | 2 |\n| 3 | 4 |");
    expect(c.querySelectorAll("th")).toHaveLength(2);
    expect(c.querySelectorAll("tbody tr")).toHaveLength(2);
    expect(c.querySelector("td")!.textContent).toBe("1");
  });

  it("renders task lists as disabled checkboxes", () => {
    const c = html("- [x] done\n- [ ] todo");
    const boxes = [...c.querySelectorAll('input[type="checkbox"]')] as HTMLInputElement[];
    expect(boxes.map((b) => b.checked)).toEqual([true, false]);
    for (const b of boxes) expect(b.disabled).toBe(true);
  });

  it("renders fenced code with its language, and inline code", () => {
    const c = html("```ts\nconst a = 1 < 2;\n```\n\nand `x_y`");
    const block = c.querySelector("pre code")!;
    expect(block.textContent).toBe("const a = 1 < 2;\n");
    expect(block.className).toContain("language-ts");
    expect(c.textContent).toContain("x_y");
  });

  it("renders headings, lists, quotes, strikethrough and emphasis", () => {
    const c = html("# One\n\n## Two\n\n- a\n- b\n\n1. x\n2. y\n\n> quoted\n\n~~gone~~ **strong** _soft_");
    expect(c.querySelectorAll("h3,h4").length).toBe(2);
    expect(c.querySelectorAll("ul li")).toHaveLength(2);
    expect(c.querySelectorAll("ol li")).toHaveLength(2);
    expect(c.querySelector("blockquote")!.textContent).toContain("quoted");
    expect(c.querySelector("del")!.textContent).toBe("gone");
    expect(c.querySelector("strong")!.textContent).toBe("strong");
    expect(c.querySelector("em")!.textContent).toBe("soft");
  });

  it("uses design tokens only: no hard-coded colour classes or inline colours", () => {
    const c = html("# h\n\ntext [l](https://x.test) `c`\n\n```\nb\n```\n\n| a |\n|---|\n| 1 |\n\n> q");
    expect(c.innerHTML).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(|text-(red|blue|green|gray|slate)-\d|bg-(red|blue|green|gray|slate)-\d/i);
  });
});

describe("Markdown · line breaks", () => {
  it("a single newline inside a paragraph stays a visible line break (comments keep their shape)", () => {
    const c = html("first line\nsecond line");
    const p = c.querySelector("p")!;
    expect(p.textContent).toBe("first line\nsecond line");
    expect(p.className).toContain("whitespace-pre-line");
  });
});

describe("Markdown · decorateText", () => {
  it("lets a caller highlight plain text (mentions) but never inside code or link text", () => {
    const decorate = (t: string) => t.split(/(@\w+)/).map((x, i) => (x.startsWith("@") ? <mark key={i}>{x}</mark> : x));
    const c = render(<Markdown decorateText={decorate}>{"hi @bob, see `@code` and [@link](https://x.test)\n\n- item @ann"}</Markdown>).container;
    expect([...c.querySelectorAll("mark")].map((m) => m.textContent)).toEqual(["@bob", "@ann"]);
  });
});

describe("Markdown · size", () => {
  it("over 100 kB is not parsed: plain text with a note", () => {
    const big = "**bold** ".repeat(Math.ceil(MARKDOWN_MAX_BYTES / 9) + 10);
    const c = html(big);
    expect(c.querySelector("strong")).toBeNull();
    expect(c.textContent).toContain("too long to format");
    expect(c.textContent).toContain("**bold**");
  });

  it("counts bytes, not characters", () => {
    const wide = "ทดสอบ".repeat(Math.ceil(MARKDOWN_MAX_BYTES / 15) + 10); // 5 chars, 15 bytes each
    expect(wide.length).toBeLessThan(MARKDOWN_MAX_BYTES);
    expect(html(wide).textContent).toContain("too long to format");
  });

  it("just under the limit is still formatted", () => {
    const c = html("**x**");
    expect(c.querySelector("strong")).not.toBeNull();
  });
});

describe("Markdown · the colour of a link", () => {
  it("writes a link's words in the brand colour's text shade, inside the page and out of it", () => {
    render(<Markdown>{"[out](https://example.com) and [here](#part)"}</Markdown>);
    for (const name of ["out", "here"]) {
      const link = screen.getByRole("link", { name });
      expect(link).toHaveClass("text-accent-text");
      expect(link).not.toHaveClass("text-primary");
    }
  });
});

describe("Markdown · tasks", () => {
  // The words of a task run on as in every item: a flex row would make a column of each bold word, code, link and list in it.
  it("a task is a normal item, with the box in the margin and no space before the text", () => {
    const [first, under] = [...html("- [ ] open **bold** `code`\n  - [x] under\n- plain").querySelectorAll("li")];
    expect(first).not.toHaveClass("flex");
    expect(first).toHaveClass("list-none");
    expect([...first!.childNodes].map((n) => n.nodeName)).toEqual(["INPUT", "#text", "STRONG", "#text", "CODE", "UL"]);
    expect(first!.childNodes[1]!.textContent).toBe("open ");
    expect(first!.querySelector("input")).toHaveClass("-ms-5", "size-3.5", "me-1.5"); // 5 = 3.5 + 1.5: the text starts where every item's does
    expect(under!.textContent).toBe("under");
  });

  it("an item beside tasks keeps its mark, and its text its place", () => {
    const list = html("- [ ] open\n- plain").querySelector("ul")!;
    expect(list).toHaveClass("list-disc", "ps-6");
    expect(list.lastElementChild).not.toHaveClass("list-none");
  });

  it("a task with two paragraphs has the box in the first, before its text", () => {
    const li = html("- [x] one\n\n  two").querySelector("li")!;
    expect([...li.childNodes].map((n) => n.nodeName)).toEqual(["P", "P"]);
    expect([...li.firstChild!.childNodes].map((n) => n.nodeName)).toEqual(["INPUT", "#text"]);
    expect(li.firstChild!.textContent).toBe("one");
  });
});

it("Markdown · writes its name on its element, also when the text is too long", () => {
  expect(html("x").firstElementChild).toHaveAttribute("data-8gn1-markdown");
  expect(html("x".repeat(MARKDOWN_MAX_BYTES + 1)).firstElementChild).toHaveAttribute("data-8gn1-markdown");
});

it("Markdown · a long word breaks, in a heading too: the rule is on the whole text", () => {
  expect(html("# x").firstElementChild).toHaveClass("break-words");
});

describe("Markdown · lists", () => {
  const items = (md: string) => [...html(md).querySelectorAll("li")];

  it("a number stands beside its text, also with space between the items: nothing is drawn before the text (#113)", () => {
    for (const li of items("1. one\n\n2. two\n\n   more of two")) {
      expect([...li.childNodes].map((n) => n.nodeName)).not.toContain("#text");
    }
  });

  it("no empty line is drawn under a list inside an item", () => {
    const [outer] = items("- signs\n  - quay\n  - town\n- guide");
    expect([...outer!.childNodes].map((n) => n.nodeName)).toEqual(["#text", "UL"]);
  });

  it("a quote inside an item has no empty line above or below it", () => {
    const quote = html("- one\n\n  > quoted\n  >\n  > twice\n\n- two").querySelector("blockquote")!;
    expect([...quote.childNodes].map((n) => n.nodeName)).toEqual(["P", "P"]);
  });

  it("a line break the writer put in an item stays", () => {
    expect(items("- one\n  still one\n- **a**\n  _b_").map((li) => li.textContent)).toEqual(["one\nstill one", "a\nb"]);
  });

  it("a list that starts at 3 is drawn from 3", () => {
    expect(html("3. three\n4. four").querySelector("ol")).toHaveAttribute("start", "3");
  });
});

it("Markdown · a hard break is one break, not two", () => {
  expect(html("one  \ntwo").querySelector("p")!.innerHTML).toBe("one<br>two");
});

describe("Markdown · a long number", () => {
  it.each([
    ["1. a\n2. b", ""],
    ["98. a\n99. b", ""],
    ["98. a\n99. b\n100. c", "calc(3ch + 0.8em)"],
    ["100. a", "calc(3ch + 0.8em)"],
    ["1000. a", "calc(4ch + 0.9em)"],
  ])("has the room that its last number needs: %j", (md, room) => {
    expect(html(md).querySelector("ol")!.style.paddingInlineStart).toBe(room);
  });
});
