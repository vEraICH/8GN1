---
"@8gn1/ui": patch
---

**Toasts:** on a page that a server drew, `ToastProvider` and `ToasterProvider` no longer throw away a part whose code comes late. Before, the part fell back to its `Suspense` words until the code was there, and what a person had written in it was lost. You change nothing.
