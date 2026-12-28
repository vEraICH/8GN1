# App frames: how others do the frame of an app

28 December 2026. Written by the architect for the shell's design (#366, part of #193). The owner asked how many ways there are before 8GN1 fixes one, because an agent should choose a frame from the person's intent.

## Result

There are **five frames on a wide screen**, **two ways on a phone**, and **one add-on**. Which one fits follows from two things an agent can read off the intent: how many main places the app has, and whether the screen is one job. A count is something the verifier can check.

**Recommended for 0.2.0, not yet decided by the owner:** three frames in one `Shell`, chosen by one option: side navigation, top navigation, and no navigation. Two levels, the right panel and the bottom bar wait for a design of their own.

## What was read

The code of 14 libraries as it stood on 28 December 2026: shadcn/ui, Kumo, Mantine, Ant Design, Carbon, Material UI, Primer, React Spectrum, Chakra UI, Ark UI, HeroUI, Base UI, Radix Themes, Headless UI. Parts were counted, not examples, except where "as blocks" is said.

Written guidance: PatternFly's navigation and page guidelines, Material Design's guidance on navigation by window size, and Nielsen Norman Group's article on left-side vertical navigation.

## The frames

| Frame | What it is | Who has it | Fits |
|---|---|---|---|
| Side navigation | Places down the left, a bar on top | 8 of 14: shadcn/ui, Kumo, Mantine, Ant Design, Carbon, Material UI, Primer, React Spectrum | Many places, used all day |
| Rail | The side navigation, always narrow: icons, no words | 4, as an option of the side navigation: shadcn/ui, Kumo, Ant Design, Carbon. Material Design has it as a part of its own | 3 to 7 places, when width matters more than words |
| Top navigation | Places across the bar, no side column | About half, as a navigation bar or menu: Carbon, Ant Design, Primer, HeroUI, Radix Themes, Base UI, Ark UI, Chakra UI | Few places, pages that want the width |
| Two levels | Sections in a rail or the bar, the chosen section's pages in a second column | Carbon, Ant Design, Primer; shadcn/ui as blocks; PatternFly | A big product with sections |
| No navigation | A bar with a way back and a title | No library ships it as a frame; it is built by leaving the navigation out | One job: a form in steps, sign-in, a reader |

| On a phone | What it is | Who has it | Fits |
|---|---|---|---|
| Drawer | The navigation behind a menu button, sliding over the page | 6 of the 8 with a side navigation | Any number of places |
| Bottom bar | 3 to 5 places as icons along the bottom | 1 of 14: Material UI. It is Material Design's advice for few places | A phone-first app with 3 to 5 places |

| Add-on | What it is | Who has it | Fits |
|---|---|---|---|
| A second panel on the right | The details of what is chosen in the page | 6: Mantine, Carbon, Primer, Ant Design, shadcn/ui, Kumo | A list and its details |

Also seen: a second level of places under a place, in most libraries with a side navigation; "floating" and "inset" looks of the side navigation, in shadcn/ui and Kumo. The second is a look, not a frame, and 8GN1's shadow rule already excludes it.

shadcn/ui ships 16 sidebar blocks. Their descriptions are a fair list of what people ask for: grouped sections, collapsible sections, submenus, collapse to icons, a secondary navigation, nested sidebars, a file tree, a calendar, a right sidebar, a left and a right one, a sticky site header.

## What the guidance says about choosing

- **PatternFly:** horizontal navigation when there are fewer than five primary items; vertical navigation from five up, or when there is a second level. <https://www.patternfly.org/components/navigation/design-guidelines/>
- **Material Design:** by window width and number of places. A bottom navigation bar for few places on a compact window, a rail on wider ones for three to seven, the wide navigation beyond that. The 2025 update folds the navigation drawer into an expanded rail. <https://developer.android.com/develop/ui/compose/navigation#adaptive-navigation>
- **Nielsen Norman Group:** left-side vertical navigation holds as many top-level places as needed and is easier to scan; it costs width. <https://www.nngroup.com/articles/vertical-nav/>

## From intent to frame

| The person asks for | Frame |
|---|---|
| An app with five or more main places, or one that will grow | Side |
| A small tool with two to four places, and pages that want the width | Top |
| One job from start to end: sign-in, a set-up in steps, a form, a document to read | None |
| A big product with sections that each hold many pages | Two levels |
| An app for the phone first, three to five places | Bottom bar |

## What each would cost in 8GN1

| Frame | Cost | Why |
|---|---|---|
| Side, with folding and the phone drawer | The base | Needed whatever is chosen |
| None | Almost nothing | The bar alone, with a way back |
| Top | Small to medium | The same items drawn in a row. Held to five places by rule, so no overflow menu |
| Right panel | Medium | A new part, and how it folds on a phone |
| Two levels | Large | A second column, two current places, twice the folding |
| Bottom bar | Medium | A second phone behaviour, and the safe areas of a phone |

## Not checked

- "About half" for top navigation is a reading, not a count: libraries name these parts differently.
- Three design systems' guidance was read, not all. Apple's and Microsoft's were not read for this.
- No real products were surveyed, only libraries and guidance.
- A library's frame may have changed since the day it was read.
