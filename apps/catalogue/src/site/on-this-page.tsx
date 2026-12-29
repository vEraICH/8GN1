// The rail at the right of a long page: what is on it, and where the reader is.
import * as React from "react";
import type { Host } from "./chrome";

export interface Place {
  id: string;
  title: string;
  inside?: Place[];
}

/** How far from the top of the window a part counts as reached: under both bars, and a little more. */
const LINE = 170;

/** The part that is being read: the last one whose start has passed the line, or the last of all at the page's end. */
function useHere(ids: string) {
  const [here, setHere] = React.useState("");
  React.useEffect(() => {
    let asked = 0;
    const look = () => {
      asked = 0;
      const all = ids.split(" ");
      const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2 && scrollY > 0;
      const passed = all.filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= LINE);
      setHere((atEnd ? all.at(-1) : passed.at(-1)) ?? "");
    };
    const ask = () => {
      asked ||= requestAnimationFrame(look);
    };
    look();
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(asked);
      removeEventListener("scroll", ask);
      removeEventListener("resize", ask);
    };
  }, [ids]);
  return here;
}

export function OnThisPage({ places, host }: { places: Place[]; host: Host }) {
  const here = useHere(places.flatMap((place) => [place.id, ...(place.inside ?? []).map((p) => p.id)]).join(" "));
  const rail = React.useRef<HTMLElement>(null);
  // A long list scrolls by itself, so that the part being read stays in view in it. The page does not move.
  React.useEffect(() => {
    const box = rail.current;
    const link = box?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!box || !link) return;
    const top = link.offsetTop - box.offsetTop;
    if (top < box.scrollTop + 40) box.scrollTop = top - 40;
    else if (top > box.scrollTop + box.clientHeight - 60) box.scrollTop = top - box.clientHeight + 60;
  }, [here]);
  const link = ({ id, title }: Place) => (
    <a href={`#${id}`} aria-current={here === id ? "location" : undefined} onClick={host.oneFile ? (e) => (e.preventDefault(), document.getElementById(id)?.scrollIntoView()) : undefined}>
      {title}
    </a>
  );
  return (
    <nav ref={rail} className="x-here" aria-labelledby="h-here">
      <h2 id="h-here">On This Page</h2>
      <ul>
        {places.map((place) => (
          <li key={place.id}>
            {link(place)}
            {place.inside?.length ? (
              <ul>
                {place.inside.map((inner) => (
                  <li key={inner.id}>{link(inner)}</li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>
    </nav>
  );
}
