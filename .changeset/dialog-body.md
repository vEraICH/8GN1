---
"@8gn1/ui": minor
---

New: `DialogBody`, the part of a dialog between `DialogHeader` and `DialogFooter`. It takes the room that is left and scrolls inside itself, so header and footer stay in view, and you write no layout class. While it can scroll it is reached with the Tab key.

```tsx
<DialogContent size="lg">
  <DialogHeader>…</DialogHeader>
  <DialogBody>…</DialogBody>
  <DialogFooter>…</DialogFooter>
</DialogContent>
```

It is optional, and a dialog without it is as it was. There is nothing you must change. A large dialog from before, with a body of your own (`min-h-0 flex-1 overflow-y-auto p-5`), keeps working; `DialogBody` takes the place of that element and its classes. It puts 3 steps between the things in it, so take out a `gap-3` of your own.
