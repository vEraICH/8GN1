import { createRoot } from "react-dom/client";
import { Pagination } from "../src/components/pagination/pagination";
import { SegmentedButton, SegmentedControl } from "../src/components/segmented/segmented";
import { Tabs, TabsList, TabsTrigger } from "../src/components/tabs/tabs";

// The page of forced-chosen.spec.ts: what is chosen among others of its place in the row, also disabled, what is
// disabled among what is not, and each class for forced colours beside a twin without it.
const PLACES = ["One", "Two", "Three", "Four", "Five"];
const none = () => {};

function Chosen() {
  return (
    <div className="flex flex-col items-start gap-4 bg-background p-4">
      {[false, true].map((off) => (
        <div key={String(off)} data-row={off ? "disabled" : "on"} className="flex flex-col items-start gap-4">
          <Tabs value="Three" activationMode="manual" onValueChange={none}>
            <TabsList>
              {PLACES.map((name) => (
                <TabsTrigger key={name} value={name} disabled={off}>
                  {name}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <SegmentedControl aria-label="View">
            {PLACES.map((name) => (
              <SegmentedButton key={name} active={name === "Three"} disabled={off}>
                {name}
              </SegmentedButton>
            ))}
          </SegmentedControl>
        </div>
      ))}
      <div data-row="pages">
        <Pagination page={5} pageCount={9} onPageChange={none} />
      </div>
      <fieldset disabled data-row="held">
        <Pagination page={5} pageCount={9} onPageChange={none} label="Pages that are held" />
      </fieldset>
      <div data-row="first">
        <Pagination page={1} pageCount={5} onPageChange={none} label="Pages at the start" />
      </div>
    </div>
  );
}

/** A count and an icon, as a client puts them inside a tab or a segment. */
const Inside = () => (
  <>
    <span className="bg-success-bg text-success-text">4</span>
    <svg aria-hidden="true" className="size-4" viewBox="0 0 16 16">
      <path fill="currentColor" d="M0 0h16v16z" />
    </svg>
  </>
);

/** The third one is chosen and disabled, the fourth is disabled, the others are not. */
const isOff = (name: string) => name === "Three" || name === "Four";

function Off() {
  return (
    <div className="flex flex-col items-start gap-4 bg-background p-4">
      {(["horizontal", "vertical"] as const).map((way) => (
        <div key={way} data-row={way} className="flex flex-col items-start gap-4">
          <Tabs value="Three" orientation={way} activationMode="manual" onValueChange={none}>
            <TabsList className={way === "vertical" ? "flex-col" : undefined}>
              {PLACES.map((name) => (
                <TabsTrigger key={name} value={name} disabled={isOff(name)}>
                  {name}
                  {way === "vertical" && <Inside />}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <SegmentedControl aria-label="View">
            {PLACES.map((name) => (
              <SegmentedButton key={name} active={name === "Three"} disabled={isOff(name)}>
                {name}
                {way === "vertical" && <Inside />}
              </SegmentedButton>
            ))}
          </SegmentedControl>
        </div>
      ))}
      <fieldset disabled data-row="group" className="flex flex-col items-start gap-4">
        <Tabs value="Three" onValueChange={none}>
          <TabsList>
            {PLACES.map((name) => (
              <TabsTrigger key={name} value={name}>
                {name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <SegmentedControl aria-label="View">
          {PLACES.map((name) => (
            <SegmentedButton key={name} active={name === "Three"}>
              {name}
            </SegmentedButton>
          ))}
        </SegmentedControl>
        <Pagination page={5} pageCount={9} onPageChange={none} />
      </fieldset>
    </div>
  );
}

/** A class of the theme for forced colours, on a box that says in our own classes something else. */
const CLASSES = ["forced-chosen", "forced-edge", "forced-edge-2", "forced-no-edge", "forced-line", "forced-waiting"];
// Only classes that our components use too: the harness does not look for class names in this folder.
const OURS = "h-8 w-32 border border-transparent bg-surface-2 text-muted hover:border-border-strong hover:bg-hover hover:text-foreground data-[state=active]:text-foreground";

function Classes() {
  return (
    <div className="flex flex-col items-start gap-2 bg-background p-4">
      {["", ...CLASSES].map((name) => (
        <div key={name} data-class={name || "none"} data-state="active" tabIndex={0} className={`${OURS} focus-ring ${name}`}>
          Words <span className="bg-success-bg text-success-text">4</span>
        </div>
      ))}
      <div data-class="holds" className="forced-chosen">
        {CLASSES.slice(1).map((name) => (
          <span key={name} data-in={name} className={`border border-transparent bg-surface-2 ${name}`}>
            4
          </span>
        ))}
        <button type="button" className="focus-ring">
          Open
        </button>
      </div>
      {/* Not a control, so that the browser greys nothing here by itself. */}
      <div data-class="forced-off" className="forced-off h-8 w-32">
        Words <span className="bg-success-bg text-success-text">4</span>
        <span className="forced-edge">5</span>
      </div>
      <div data-class="forced-off-edge" className="forced-off forced-edge h-8 w-32">
        Words
      </div>
      <div data-class="inside" tabIndex={0} className="forced-chosen focus-ring-inside h-8 w-32">
        Words
      </div>
    </div>
  );
}

const PAGES = { chosen: Chosen, off: Off, classes: Classes };

export function draw(what: keyof typeof PAGES) {
  const Drawn = PAGES[what];
  createRoot(document.body.appendChild(document.createElement("div"))).render(<Drawn />);
}
