---
"@8gn1/ui": patch
---

PageDown, Space and the arrow keys reach the page of a `Shell` by the keyboard alone, without a click into it first. No code has to change. The page does not take the focus by itself: right after it opens, press Tab until it has the ring, or use "Skip to content".

**What is new**

- From 640 pixels up, while the page can scroll, `ShellMain` is a stop of the Tab key. It keeps its role `main`. While the page cannot scroll, and under 640 pixels, where the document scrolls, it is as before: only the link "Skip to content" brings the focus to it.
- A `tabIndex` that you give `ShellMain` stands.

**What looks different**

- The page shows the focus ring inside its edge when the Tab key reaches it.

**Works differently, without an error**

- The Tab key stops once more, at the page, after the bar and before the first control in the page.

**What your own tests will notice**

- In a browser, `main` has `tabindex="0"` while it scrolls, where it had `-1`. A test that counts Tab stops counts one more. In jsdom, which has no layout, nothing changes.
