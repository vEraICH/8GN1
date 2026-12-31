---
"@8gn1/ui": patch
---

A server page of an app with server components can now draw `ConfirmDialog` and `Switch`, with server actions as their handlers. In 0.1.1 the build failed on them. A plain function as a handler still needs a file of your own with `"use client"`. Nothing to change in your code.
