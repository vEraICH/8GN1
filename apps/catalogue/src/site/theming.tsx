// Theming: try a brand colour on live components and take the lines that set it, then the theme's names.
import * as React from "react";
import { SegmentedButton, SegmentedControl } from "../ui";
import type { Host } from "./chrome";
import { Sections } from "./pages";
import { Code, Live, Words, type Theme } from "./shared";
import { ACCENTS, NAMES, NAMES_NOTE, themeCss, themingLede, themingWords, whiteOn } from "./theming-text";

export function ThemingPage({ host, theme, setTheme }: { host: Host; theme: Theme; setTheme: (theme: Theme) => void }) {
  const [colour, setColour] = React.useState(ACCENTS[0]!);
  const now = theme === "dark" ? colour.dark : colour.light;
  const own = !ACCENTS.includes(colour);
  const contrast = whiteOn(now);
  React.useEffect(() => {
    const root = document.documentElement.style;
    if (colour !== ACCENTS[0]) {
      root.setProperty("--brand-accent", now);
      root.setProperty("--ring", `${now}55`);
    }
    return () => {
      root.removeProperty("--brand-accent");
      root.removeProperty("--ring");
    };
  }, [colour, now]);

  return (
    <main>
      <div className="x-wrap x-page-head">
        <a className="x-crumb" href={host.href({ kind: "home" })}>
          8GN1
        </a>
        <h1 className="x-h1">Theming</h1>
        <p className="x-lede">{themingLede}</p>
      </div>
      <div className="x-wrap">
        <section className="x-panel x-try" aria-label="Try a colour">
          <div className="x-try-set">
            <h2 className="x-sect">Try your colour</h2>
            <div className="x-swatches" role="group" aria-label="Brand colour">
              {ACCENTS.map((a) => (
                // eslint-disable-next-line 8gn1/no-inline-styles -- each dot shows a colour that is data, not a class
                <button key={a.name} type="button" className="x-swatch" aria-label={a.name} aria-pressed={a === colour} style={{ background: theme === "dark" ? a.dark : a.light }} onClick={() => setColour(a)} />
              ))}
            </div>
            <label className="x-own">
              <input type="color" value={now.toLowerCase()} onChange={(e) => setColour({ name: "Your own", light: e.target.value.toUpperCase(), dark: e.target.value.toUpperCase() })} />
              <span>
                {own ? "Your own colour" : "Or choose your own"}
                <b>{now}</b>
              </span>
            </label>
            <p className="x-try-white" data-low={contrast < 4.5 || undefined} role="status">
              <b>White text on it: {(Math.floor(contrast * 10) / 10).toFixed(1)} to 1.</b> {contrast < 4.5 ? "WCAG asks for 4.5 for normal text. Choose a darker one." : "WCAG asks for 4.5 for normal text."}
            </p>
            <SegmentedControl aria-label="Theme">
              <SegmentedButton active={theme === "light"} onClick={() => setTheme("light")}>
                Light
              </SegmentedButton>
              <SegmentedButton active={theme === "dark"} onClick={() => setTheme("dark")}>
                Dark
              </SegmentedButton>
            </SegmentedControl>
          </div>
          <div className="x-try-live">
            <Live slug="button" name="variants" />
            <Live slug="switch" name="offAndOn" />
            <Live slug="progress" name="progress" />
            <Live slug="tabs" name="basic" />
          </div>
          <div className="x-try-code">
            <p>In the CSS file that imports the theme. The focus ring has a value of its own.</p>
            <Code lang="theme" text={themeCss(colour.light, colour.dark)} what="the lines that set this colour" />
          </div>
        </section>

        <section className="x-names">
          <h2 className="x-sect">The names to use</h2>
          <Words>{NAMES_NOTE}</Words>
          <ul>
            {NAMES.map((row) => (
              <li key={row.names.join()}>
                <span className="x-names-dots" aria-hidden="true">
                  {row.names.map((name) => (
                    // eslint-disable-next-line 8gn1/no-inline-styles -- each square shows the colour behind a name that is read from the rule book
                    <i key={name} style={{ background: `var(--${name})` }} />
                  ))}
                </span>
                <span className="x-names-words">
                  {row.names.map((name) => (
                    <code key={name}>{name}</code>
                  ))}
                </span>
                <span>{row.is}</span>
              </li>
            ))}
          </ul>
        </section>
        <Sections>{themingWords}</Sections>
      </div>
    </main>
  );
}
