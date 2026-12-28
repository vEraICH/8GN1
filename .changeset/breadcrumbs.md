---
"@8gn1/ui": minor
---

New: `Breadcrumbs` and `Breadcrumb`, a line of names that shows where a page lives and leads back up. With more than four names the middle ones wait in a small panel behind three dots. A name with too little room is cut, and its full words are its tooltip, so a `TooltipProvider` must be above it. `asChild` takes a framework's own link. It works on a page with no shell; there the last name is plain text.
