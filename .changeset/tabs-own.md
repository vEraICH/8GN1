---
"@8gn1/ui": minor
---

`Tabs` stands on 8GN1's own code. It looks and behaves as before: the same roles for a screen reader, the arrow keys, Home and End, and a disabled tab is passed over. One dependency fewer.

Changed for a client: `Tabs`, `TabsList`, `TabsTrigger` and `TabsContent` no longer take `asChild`, and `Tabs` no longer takes `dir`. The direction is read from the page, so a page written right to left needs nothing.
