# One popover on the browser's own parts

A trial for task #234. It ships nothing. The findings are in [the report](../../docs/reports/2026-12-overlays-research.md).

```sh
node research/overlays/run.mjs
```

The report compares the trial with the Popover that stood on Radix, at commit `50f9ac7`. Since then the trial became the real Popover (#278), so today the run compares those two.

It opens our Popover of today and the trial in real browsers, asks both the same 23 questions, and compares their place and look. It takes about a minute. It needs `pnpm install` and the browsers Playwright uses: `pnpm --dir packages/ui exec playwright install`. A browser that is missing is named and left out.

| Add | What it does |
|---|---|
| `--old` | Asks WebKit 16.4, 17.4, 18.2 and 26.0 instead. Fetches them once, about 300 MB, into a temporary folder |
| `--safari` | Opens the page in Safari on this Mac, where it checks itself |
| `--phone` | Shows a page for a real phone to every device on the same network: three buttons to tap. The page says in words what each tap did, ends with one line, and prints that line here too. `/?kit=package` shows the Popover of the package instead of the trial. `/?show=hover` shows the hover card and the tooltip (#279): five things to tap. `/?show=find` shows the Combobox (#333): three fields to type in, and with `&in=dialog` or `&in=popover` one field in one of those. `&in=several` shows one field for several choices (#334), and `&in=people` a PeoplePicker that reads as text (#335). `/?show=menu` shows the menu (#280): four things to do. `/?show=dialog` shows the dialog (#281): three things to do. `/?show=section` shows a section of the shell's folded navigation (#375), drawn 720 pixels wide: two things to do. `/?show=drawer` shows the shell's drawer (#374): four things to do. `/?show=editor` shows the Markdown editor (#474), and says what has the focus, what is chosen and what the text is. Stop it with Ctrl-C |
| `--serve` | Shows the page on this computer only |
| `--toast` | Asks our toasts instead, in the same browsers: a pile, over a dialog, the keys, a finger. Prints only what is wrong. With `--old` and `--only` too. About half a minute for each browser, nearly two for the three, because the clocks are real and it asks one browser after the other, one question at a time. It waits for what should happen, up to five seconds, and a fixed time only where the time itself is asked about |
| `--at-once 4` | With `--toast`: four questions at a time, so it takes less. Believe a wrong answer only after it has been asked without this: many pages at once make a busy machine answer wrong |
| `--size` | What each popover adds to an app |
| `--all` | Prints every answer, not only where the two differ |
| `--only WORDS` | Asks only the questions with these words in them |
| `--pictures FOLDER` | Keeps pictures of both panels |

| File | What it is |
|---|---|
| `popover.tsx` | The trial. Same parts as our Popover: `Popover`, `PopoverTrigger`, `PopoverAnchor`, `PopoverContent`, `PopoverClose` |
| `place.ts` | Places the panel where the browser has no anchor positioning |
| `popover.css` | Takes away the browser's own look, and holds the anchor positioning |
| `page.tsx`, `phone.tsx`, `rest.tsx`, `find.tsx`, `menu.tsx`, `toast.tsx`, `dialog.tsx`, `section.tsx`, `drawer.tsx`, `pass.tsx`, `check.ts` | The pages: both popovers, the page for a phone, the same for the hover card and the tooltip, for the Combobox, for the menu, for the toasts, for the dialog, for a section of the folded navigation, for the shell's drawer, the scenes of the iPhone pass, and the check a page runs on itself, which is for Safari on a Mac only |
| `run.mjs` | The one command |
| `ios/` | [The iOS check](ios/README.md): the same page in real mobile Safari, on GitHub's Mac |
