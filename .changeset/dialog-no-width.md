---
"@8gn1/ui": patch
---

The checker refuses a width on `DialogContent`, as `dialog.md` rule 6 has always said: `size` is the only way to choose a width.

**What your own checks notice:** `<DialogContent className="w-…">`, `max-w-…` or `min-w-…` is now reported by `8gn1/no-restyle`. It was let through before. Take the class off and choose `size="sm"`, `"md"` or `"lg"`.
