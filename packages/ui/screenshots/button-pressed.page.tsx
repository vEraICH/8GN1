import { createRoot } from "react-dom/client";
import { Button } from "../src/components/button/button";
import { Density } from "../src/components/density/density";

// The page of button-pressed.spec.ts: every button that can show it is pressed, on, off, and with no `pressed` at all.
const ruler = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
    <path d="M3 8h18v8H3z" />
  </svg>
);

export function draw() {
  createRoot(document.body.appendChild(document.createElement("div"))).render(
    (["comfortable", "compact"] as const).map((density) => (
      <Density key={density} value={density}>
        <div className="flex flex-wrap items-start gap-2 bg-surface p-4">
          {(["ghost", "secondary", "outline"] as const).map((variant) =>
            (["xs", "sm", "md", "lg"] as const).map((size) =>
              ["word", "icon"].map((what) =>
                ([undefined, false, true] as const).map((pressed) => (
                  <Button key={`${variant} ${size} ${what} ${pressed}`} {...{ variant, size, pressed }} iconOnly={what === "icon"} aria-label={what === "icon" ? "Ruler" : undefined} data-button={`${density} ${variant} ${size} ${what} ${pressed}`}>
                    {what === "icon" ? ruler : "Preview"}
                  </Button>
                )),
              ),
            ),
          )}
        </div>
      </Density>
    )),
  );
}
